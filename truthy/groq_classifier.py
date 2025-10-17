import os
import json
import logging
import re

logger = logging.getLogger(__name__)


class GroqFactChecker:
    def __init__(self, api_key=None):
        """Initialize the Groq client for fact checking."""
        self.api_key = api_key or os.environ.get("GROQ_API_KEY")
        self.client = None
        self.async_client = None
        if self.api_key:
            try:
                from groq import Groq, AsyncGroq  # type: ignore

                self.client = Groq(api_key=self.api_key)
                self.async_client = AsyncGroq(api_key=self.api_key)
            except Exception as e:
                logger.warning(f"Groq client initialization failed: {e}")

        if not self.api_key:
            logger.warning("GROQ_API_KEY not set. Fact checking will be limited.")

    def extract_claims(self, text):
        """Extract verifiable claims from text."""
        try:
            if not self.client:
                raise RuntimeError("Groq client unavailable")
            prompt = f"""
            You are a claim extraction specialist. Extract the main factual claim or statement from this text:

            "{text}"
            
            Extract the primary claim, statement, or assertion that can be fact-checked. 
            Be liberal in what you consider a claim - news headlines, statements, assertions, or factual descriptions all count.
            Return ONLY the claim itself, nothing else.
            If the text is truly just gibberish or has absolutely no factual content, respond with "No verifiable claim found."
            """

            response = self.client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
                max_tokens=200,
            )

            extracted_claim = response.choices[0].message.content.strip()

            # Only return None if explicitly stated or if claim is too short
            if (
                "no verifiable claim" in extracted_claim.lower()
                and len(text.strip()) < 10
            ):
                return None

            # If extraction seems to have failed, use the original text
            if len(extracted_claim) < 10 and len(text.strip()) > 10:
                return text

            return extracted_claim

        except Exception as e:
            logger.error(f"Error extracting claims: {e}")
            return text

    def classify_claim(self, claim):
        """Check the claim against web search results using Groq Compound model."""
        if not claim:
            return {
                "status": "unverifiable",
                "reason": "No verifiable claim found",
                "confidence": 0.5,
            }

        try:
            if not self.client:
                raise RuntimeError("Groq client unavailable")
            prompt = f"""
            Fact-check this claim: "{claim}"
            
            Analyze whether this claim is true, false, or unverifiable based on available information.
            
            Guidelines:
            - "approved" (true): The claim is factually accurate and can be verified
            - "disputed" (false): The claim is factually incorrect or misleading
            - "unverifiable": Cannot be verified with available information or is opinion-based
            
            Respond ONLY with valid JSON in this exact format:
            {{
                "status": "approved",
                "reason": "Brief explanation of why",
                "confidence": 0.85
            }}
            
            Replace values appropriately. Confidence must be between 0.0 and 1.0.
            """

            response = self.client.chat.completions.create(
                model="groq/compound",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_tokens=500,
            )

            result = response.choices[0].message.content.strip()
            logger.debug(f"Raw Groq response: {result}")

            # Extract JSON from the response using a more robust approach
            try:
                # Try to find JSON using regex pattern matching
                json_pattern = r"\{(?:[^{}]|(?:\{[^{}]*\}))*\}"
                json_matches = re.findall(json_pattern, result)

                if json_matches:
                    # Use the largest JSON match (most likely the complete one)
                    json_str = max(json_matches, key=len)
                    parsed_result = json.loads(json_str)

                    # Ensure all required fields are present
                    if not all(
                        k in parsed_result for k in ["status", "reason", "confidence"]
                    ):
                        logger.warning(
                            f"Missing fields in JSON response: {parsed_result}"
                        )
                        raise ValueError("Missing required fields in response")

                    # Normalize the status to match our system
                    status_mapping = {
                        "true": "approved",
                        "false": "disputed",
                        "approved": "approved",
                        "disputed": "disputed",
                        "unverifiable": "unverifiable",
                        "ai-generated": "ai-generated",
                    }

                    parsed_status = parsed_result["status"].lower()
                    parsed_result["status"] = status_mapping.get(
                        parsed_status, "unverifiable"
                    )

                    # Ensure confidence is a float between 0 and 1
                    try:
                        confidence = float(parsed_result["confidence"])
                        if confidence < 0 or confidence > 1:
                            parsed_result["confidence"] = max(0, min(confidence, 1))
                    except (ValueError, TypeError):
                        parsed_result["confidence"] = 0.5

                    # Add the claim to the response
                    parsed_result["claim"] = claim

                    logger.info(f"Successful classification: {parsed_result}")
                    return parsed_result
                else:
                    # If regex fails, try a fallback approach - look for {"status":
                    logger.warning("JSON regex failed, trying alternative extraction")
                    potential_starts = [
                        result.find('{"status"'),
                        result.find("{\n"),
                        result.find('{ "status"'),
                        result.find("{\r\n"),
                        result.find("{"),
                    ]

                    # Filter out negative indices and find the earliest valid start
                    valid_starts = [idx for idx in potential_starts if idx >= 0]
                    if not valid_starts:
                        raise ValueError("No JSON start found in response")

                    json_start = min(valid_starts)
                    json_end = result.rfind("}") + 1

                    if json_end <= json_start:
                        raise ValueError("Invalid JSON structure detected")

                    json_str = result[json_start:json_end]
                    # Clean up common issues in JSON formatting
                    json_str = re.sub(r",\s*}", "}", json_str)  # Remove trailing commas

                    parsed_result = json.loads(json_str)

                    # Apply the same normalization as above
                    if not all(
                        k in parsed_result for k in ["status", "reason", "confidence"]
                    ):
                        raise ValueError("Missing required fields in response")

                    status_mapping = {
                        "true": "approved",
                        "false": "disputed",
                        "approved": "approved",
                        "disputed": "disputed",
                        "unverifiable": "unverifiable",
                        "ai-generated": "ai-generated",
                    }

                    parsed_status = parsed_result["status"].lower()
                    parsed_result["status"] = status_mapping.get(
                        parsed_status, "unverifiable"
                    )

                    # Add the claim to the response
                    parsed_result["claim"] = claim

                    logger.info(f"Fallback extraction successful: {parsed_result}")
                    return parsed_result

            except (json.JSONDecodeError, ValueError) as e:
                logger.error(
                    f"Error parsing Groq response: {e}. Response was: {result}"
                )

                # Try to extract parts separately using regex if JSON parsing fails
                try:
                    status_match = re.search(r'"status"\s*:\s*"([^"]+)"', result)
                    reason_match = re.search(r'"reason"\s*:\s*"([^"]+)"', result)
                    confidence_match = re.search(
                        r'"confidence"\s*:\s*([0-9.]+)', result
                    )

                    status = status_match.group(1) if status_match else "unverifiable"
                    reason = (
                        reason_match.group(1)
                        if reason_match
                        else "Unable to parse response"
                    )
                    confidence = (
                        float(confidence_match.group(1)) if confidence_match else 0.5
                    )

                    status_mapping = {
                        "true": "approved",
                        "false": "disputed",
                        "approved": "approved",
                        "disputed": "disputed",
                        "unverifiable": "unverifiable",
                        "ai-generated": "ai-generated",
                    }
                    status = status_mapping.get(status.lower(), "unverifiable")

                    parsed_result = {
                        "status": status,
                        "reason": reason,
                        "confidence": max(0, min(confidence, 1)),
                        "claim": claim,
                    }

                    logger.info(
                        f"Regex extraction fallback successful: {parsed_result}"
                    )
                    return parsed_result
                except Exception as inner_e:
                    logger.error(f"Regex extraction failed: {inner_e}")
                    # Final fallback response
                    return {
                        "status": "unverifiable",
                        "reason": "Unable to verify this claim due to processing error",
                        "confidence": 0.5,
                        "claim": claim,
                    }

        except Exception as e:
            logger.error(f"Error during fact checking: {str(e)}")
            return {
                "status": "unverifiable",
                "reason": "An error occurred during fact checking",
                "confidence": 0.5,
                "claim": claim,
            }

    def analyze_text(self, text):
        """Full pipeline: extract claims and fact check them."""
        # Extract the main claim
        claim = self.extract_claims(text)

        # If no claim was found, return default response
        if not claim:
            return {
                "status": "unverifiable",
                "reason": "No verifiable claim found in the text",
                "confidence": 0.5,
                "claim": "No claim identified",
            }

        # Fact check the claim
        result = self.classify_claim(claim)

        # Check for AI-generated content indicators
        ai_keywords = [
            "ai generated",
            "artificial intelligence",
            "gpt",
            "midjourney",
            "dall-e",
            "stable diffusion",
        ]
        if any(keyword in text.lower() for keyword in ai_keywords):
            result["ai_generated"] = True
            # If confidence is high for AI generation, set status
            if result["status"] == "unverifiable":
                result["status"] = "ai-generated"
        else:
            result["ai_generated"] = False

        return result


# Example usage
if __name__ == "__main__":
    fact_checker = GroqFactChecker()
    result = fact_checker.analyze_text(
        "The human eye can see more than 10 million colors."
    )
    print(json.dumps(result, indent=2))
