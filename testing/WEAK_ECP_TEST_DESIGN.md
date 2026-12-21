# WEAK EQUIVALENCE CLASS PARTITIONING (WEAK ECP)
## Project: Shopify AI Support Chatbot

### 1. Introduction
Equivalence Class Partitioning (ECP) is a black-box software testing technique in which input data is divided into groups called equivalence classes. Each class contains inputs expected to behave similarly.

Weak ECP selects representative test cases to cover each identified equivalence class at least once without testing every possible combination of inputs.

### 2. Testing Approach
The following approach is used:
1. Identify each feature and its input fields.
2. Divide input values into valid and invalid equivalence classes.
3. Select representative values from each class.
4. Define expected results for each test case.
5. Execute applicable test cases using Selenium WebDriver.
6. Record actual results and attach screenshots as evidence.

### 3. Feature-wise ECP Design

#### Feature 1: AI Customer Support Chatbot

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| AI-EC1 | Valid message | Hello, can you help me? | Message accepted |
| AI-EC2 | Empty message | "" | Message not submitted |
| AI-EC3 | Whitespace message | "   " | Message not submitted |
| AI-EC4 | Long message | A lengthy customer query | Message handled or validated |

#### Feature 2: Shopify Product Search

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| PS-EC1 | Existing product keyword | Watch | Matching products returned |
| PS-EC2 | Non-existing product | xyznonexistentproduct123 | No-match response |
| PS-EC3 | Empty search query | "" | Search not submitted |
| PS-EC4 | Descriptive product query | Black leather watch | Relevant product results |

#### Feature 3: Product Price Filtering

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| PF-EC1 | Valid price range | $100 to $300 | Products within range |
| PF-EC2 | Reversed price range | $300 to $100 | Range validation |
| PF-EC3 | Negative minimum price | -50 to 300 | Invalid value rejected |
| PF-EC4 | Negative maximum price | 100 to -20 | Invalid value rejected |
| PF-EC5 | Equal price boundaries | 100 to 100 | Exact-price handling |

#### Feature 4: FAQ and Multilingual Support

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| FAQ-EC1 | Shipping question | What is your shipping policy? | Shipping information |
| FAQ-EC2 | Return question | What is your return policy? | Return information |
| FAQ-EC3 | Urdu question | Aap ki return policy kya hai? | Appropriate Urdu response |
| FAQ-EC4 | Unrelated question | Explain quantum physics | Appropriate fallback response |

#### Feature 5: Customer Order Status Lookup

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| OL-EC1 | Existing order | Valid existing order number | Order information returned |
| OL-EC2 | Unknown order | #999999999 | Order not found response |
| OL-EC3 | Empty order input | "" | Input validation |
| OL-EC4 | Invalid order format | ABCXYZ | Invalid order response |

Note: Existing order lookup implementation is partial. Secure customer ownership verification is not implemented. Existing-order success must be verified with an authorized test order before claiming successful execution.

#### Feature 6: Image-Based Product Search

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| IMG-EC1 | Valid image | JPG product image | Image accepted for product search |
| IMG-EC2 | No image selected | No file | Upload not submitted |
| IMG-EC3 | Unsupported file | PDF document | Unsupported file rejected |
| IMG-EC4 | Unidentifiable image | Blurry or unrelated image | No-match or clarification response |

#### Feature 7: Voice Input and Spoken Replies

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| VO-EC1 | Clear speech | Find a watch | Speech converted to text |
| VO-EC2 | No speech | Silence | No query submitted |
| VO-EC3 | Microphone permission denied | Block microphone permission | Permission error handled |
| VO-EC4 | Unsupported browser | Speech recognition unavailable | Feature unavailable handled |

#### Feature 8: Restock Email Notifications

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| RS-EC1 | Valid email | user@example.com | Subscription accepted |
| RS-EC2 | Invalid email | user@ | Validation error |
| RS-EC3 | Empty email | "" | Required-field validation |
| RS-EC4 | Valid email and product | Email with out-of-stock product | Product subscription accepted |

#### Feature 9: Admin Dashboard and Store Settings

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| AD-EC1 | Valid theme setting | Supported theme value | Setting accepted |
| AD-EC2 | Empty business description | "" | Empty value handled |
| AD-EC3 | Invalid color value | notacolor | Invalid color handled |
| AD-EC4 | Supported language setting | English or Urdu | Language setting handled |

#### Feature 10: Custom Product Configurator

| Class ID | Input Class | Representative Input | Expected Result |
|---|---|---|---|
| CP-EC1 | Valid configuration | Supported product options | Configuration generated |
| CP-EC2 | Missing required options | No option selected | Required option validation |
| CP-EC3 | Invalid option | Unsupported option | Invalid selection rejected |
| CP-EC4 | Incomplete configuration | Only some options selected | Completion prompt |

Implementation Status: NOT IMPLEMENTED.
Testing Status: BLOCKED.
No Selenium execution or successful test result is claimed for this feature.

### 4. Selenium Test Execution Mapping

The following Selenium test files were used to automate representative Weak ECP test cases.

| Feature | Selenium Test File | Test Cases |
|---|---|---:|
| AI Chatbot | test_chatbot.py | 3 |
| Product Search | test_product_search.py | 5 |
| Price Filtering | test_price_filter.py | 5 |
| FAQ and Multilingual | test_faq_multilingual.py | 3 |
| Order Lookup | test_order_lookup.py | 2 |
| Image Search | test_image_search.py | 2 |
| Voice Input | test_voice_input.py | 2 |
| Restock Notifications | test_restock.py | 2 |
| Admin Dashboard | test_admin_dashboard.py | 3 |
| Custom Configurator | Not available | 0 |
| **TOTAL** | **9 test files** | **27** |

#### Product Search Execution Results

Five Selenium test cases were executed successfully:

| Test Case | Input | Execution |
|---|---|---|
| Valid product query | Show me black shoes | PASS |
| Non-existing product | Do you sell xyznonexistentproduct123? | PASS |
| Empty input | Empty message | PASS |
| Descriptive query | Find me a black leather watch | PASS |
| Long query | Detailed black leather watch request | PASS |

**Observed Results:**
- Non-existing product query correctly received a store-specialization response.
- Descriptive query initially returned a relevant watch recommendation, but a later run returned a fallback response.
- Valid and long queries sometimes returned fallback responses.
- PASS indicates successful Selenium execution and query submission, not guaranteed correctness of the AI-generated answer.

### 5. Testing Limitations

- Selenium PASS results do not necessarily establish backend functional correctness.
- Product search sometimes returned fallback responses.
- Price filtering produced a fallback response during the observed test.
- Shipping FAQ queries produced fallback responses during the observed test.
- Existing-order success was not verified using an authorized existing order.
- Image recognition was not verified with an actual uploaded image.
- Voice transcription was not verified.
- Restock email delivery was not verified end-to-end through Selenium.
- Admin setting persistence was not verified.
- Custom Product Configurator has not been implemented.


## 6. Final Selenium Execution Results

The complete Selenium test suite was executed using:

`python -m pytest .\testing -v -s`

| Feature | Tests | Passed |
|---|---:|---:|
| AI Chatbot | 3 | 3 |
| Product Search | 5 | 5 |
| Price Filtering | 5 | 5 |
| FAQ and Multilingual | 3 | 3 |
| Order Lookup | 2 | 2 |
| Image Search | 2 | 2 |
| Voice Input | 2 | 2 |
| Restock Notifications | 2 | 2 |
| Admin Dashboard | 3 | 3 |
| **Total** | **27** | **27** |

**Final Result:** 27 passed, 0 failed.

**Execution Duration:** 1115.19 seconds (18 minutes 35 seconds).

All 27 automated test cases completed successfully. A passing Selenium test confirms that the test's implemented assertions were satisfied; it does not independently establish that every AI response or business feature works correctly. Functional limitations are documented separately.

### 7. Conclusion

Weak ECP was used to identify representative valid and invalid input classes for the chatbot's existing and planned features. Selenium WebDriver automated the available UI test scenarios. Product Search was expanded to five representative test cases, including valid, non-existing, empty, descriptive, and long queries. Features that could not be functionally verified are reported with their limitations rather than being marked as successful.