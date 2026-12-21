
import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


def test_product_search():
    driver = webdriver.Chrome()
    driver.maximize_window()

    try:
        driver.get("https://assistant-chat-bot-ten.vercel.app/widget")
        wait = WebDriverWait(driver, 60)

        emoji = "\U0001F4AC"
        buttons = driver.find_elements(
            By.XPATH, f"//button[contains(., '{emoji}')]"
        )

        for button in reversed(buttons):
            if button.is_displayed():
                driver.execute_script(
                    "arguments[0].click();", button
                )
                break

        chat_input = wait.until(
            EC.visibility_of_element_located(
                (By.CSS_SELECTOR, "input[placeholder='Message...']")
            )
        )

        query = "Show me black shoes"

        chat_input.send_keys(query)

        send_button = driver.find_element(
            By.XPATH, "//button[contains(., '➤')]"
        )

        driver.execute_script(
            "arguments[0].click();", send_button
        )

        # Wait for the submitted query to appear in chat
        wait.until(
            lambda d: query in d.find_element(
                By.TAG_NAME, "body"
            ).text
        )

        time.sleep(15)

        print("\n========== PRODUCT SEARCH RESULT ==========")
        print(driver.find_element(By.TAG_NAME, "body").text)

        driver.save_screenshot("product_search_valid.png")
        print("\nScreenshot saved: product_search_valid.png")

    finally:
        driver.quit()


def test_product_search_no_match():
    driver = webdriver.Chrome()
    driver.maximize_window()

    try:
        driver.get("https://assistant-chat-bot-ten.vercel.app/widget")
        wait = WebDriverWait(driver, 60)

        emoji = "\U0001F4AC"
        buttons = driver.find_elements(
            By.XPATH, f"//button[contains(., '{emoji}')]"
        )

        for button in reversed(buttons):
            if button.is_displayed():
                driver.execute_script("arguments[0].click();", button)
                break

        chat_input = wait.until(
            EC.visibility_of_element_located(
                (By.CSS_SELECTOR, "input[placeholder='Message...']")
            )
        )

        query = "Do you sell xyznonexistentproduct123?"
        chat_input.send_keys(query)

        send = driver.find_element(
            By.XPATH, "//button[contains(., '➤')]"
        )
        driver.execute_script("arguments[0].click();", send)

        wait.until(lambda d: query in d.find_element(By.TAG_NAME, "body").text)
        time.sleep(15)

        print(driver.find_element(By.TAG_NAME, "body").text)
        driver.save_screenshot("product_search_no_match.png")

    finally:
        driver.quit()


def test_product_search_empty():
    driver = webdriver.Chrome()
    driver.maximize_window()

    try:
        driver.get("https://assistant-chat-bot-ten.vercel.app/widget")
        wait = WebDriverWait(driver, 60)

        emoji = "\U0001F4AC"
        buttons = driver.find_elements(
            By.XPATH, f"//button[contains(., '{emoji}')]"
        )

        for button in reversed(buttons):
            if button.is_displayed():
                driver.execute_script("arguments[0].click();", button)
                break

        chat_input = wait.until(
            EC.visibility_of_element_located(
                (By.CSS_SELECTOR, "input[placeholder='Message...']")
            )
        )

        assert chat_input.get_attribute("value") == ""

        driver.save_screenshot("product_search_empty.png")
        print("Empty product search input checked.")

    finally:
        driver.quit()

