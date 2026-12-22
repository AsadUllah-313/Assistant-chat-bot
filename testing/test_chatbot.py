from pathlib import Path

SCREENSHOT_DIR = Path(__file__).resolve().parent / 'screenshots'
SCREENSHOT_DIR.mkdir(exist_ok=True)

import pytest
import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

URL = "https://assistant-chat-bot-ten.vercel.app/widget"



@pytest.fixture
def driver():
    browser = webdriver.Chrome()
    browser.maximize_window()
    browser.get(URL)

    wait = WebDriverWait(browser, 60)

    try:
        # Wait for page to load
        wait.until(
            EC.presence_of_element_located((By.TAG_NAME, "body"))
        )

        emoji = "\U0001F4AC"

        # Try visible chatbot launcher buttons
        launchers = browser.find_elements(
            By.XPATH, f"//button[contains(., '{emoji}')]"
        )

        opened = False

        for button in reversed(launchers):
            if button.is_displayed():
                browser.execute_script(
                    "arguments[0].click();", button
                )

                try:
                    wait.until(
                        EC.visibility_of_element_located(
                            (By.CSS_SELECTOR,
                             "input[placeholder='Message...']")
                        )
                    )
                    opened = True
                    break
                except Exception:
                    continue

        if not opened:
            browser.save_screenshot(str(SCREENSHOT_DIR / "chatbot_open_failed.png"))
            raise AssertionError("Chatbot input could not be opened.")

    except Exception:
        browser.quit()
        raise

    yield browser
    browser.quit()



def test_valid_chat_message(driver):
    wait = WebDriverWait(driver, 30)

    message = "Hello, can you help me?"

    chat_input = driver.find_element(
        By.CSS_SELECTOR, "input[placeholder='Message...']"
    )
    chat_input.send_keys(message)

    send_button = driver.find_element(
        By.XPATH, "//button[contains(., '➤')]"
    )
    driver.execute_script("arguments[0].click();", send_button)

    wait.until(
        lambda d: message in d.find_element(By.TAG_NAME, "body").text
    )

    driver.save_screenshot(str(SCREENSHOT_DIR / "valid_chat_message.png"))
    print("Valid message submitted successfully.")


def test_empty_message(driver):
    chat_input = driver.find_element(
        By.CSS_SELECTOR, "input[placeholder='Message...']"
    )

    assert chat_input.get_attribute("value") == ""

    driver.save_screenshot(str(SCREENSHOT_DIR / "empty_message.png"))
    print("Empty input condition checked.")


def test_whitespace_message(driver):
    chat_input = driver.find_element(
        By.CSS_SELECTOR, "input[placeholder='Message...']"
    )

    chat_input.send_keys("   ")

    assert chat_input.get_attribute("value").strip() == ""

    driver.save_screenshot(str(SCREENSHOT_DIR / "whitespace_message.png"))
    print("Whitespace input condition checked.")
