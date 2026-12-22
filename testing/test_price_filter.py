from pathlib import Path

SCREENSHOT_DIR = Path(__file__).resolve().parent / 'screenshots'
SCREENSHOT_DIR.mkdir(exist_ok=True)

import time
import pytest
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
    emoji = "\U0001F4AC"

    buttons = browser.find_elements(
        By.XPATH, f"//button[contains(., '{emoji}')]"
    )

    for button in reversed(buttons):
        if button.is_displayed():
            browser.execute_script("arguments[0].click();", button)
            break

    wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "input[placeholder='Message...']")
        )
    )

    yield browser
    browser.quit()


def send_query(driver, query):
    wait = WebDriverWait(driver, 60)

    chat_input = wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "input[placeholder='Message...']")
        )
    )

    chat_input.send_keys(query)

    send_button = driver.find_element(
        By.XPATH, "//button[contains(., '➤')]"
    )

    driver.execute_script(
        "arguments[0].click();", send_button
    )

    wait.until(
        lambda d: query in d.find_element(By.TAG_NAME, "body").text
    )

    time.sleep(15)

    response = driver.find_element(By.TAG_NAME, "body").text
    print("\nPRICE FILTER RESULT:\n", response)

    return response


def test_valid_price_range(driver):
    query = "Show me watches between $100 and $300"
    response = send_query(driver, query)

    assert query in response
    assert len(response) > len(query)

    driver.save_screenshot(str(SCREENSHOT_DIR / "price_filter_valid.png"))


def test_no_matching_price_range(driver):
    query = "Show me watches under $0"
    response = send_query(driver, query)

    assert query in response
    assert len(response) > len(query)

    driver.save_screenshot(str(SCREENSHOT_DIR / "price_filter_no_match.png"))



def test_reversed_price_range(driver):
    query = "Show me watches between $300 and $100"
    response = send_query(driver, query)

    assert query in response
    driver.save_screenshot(str(SCREENSHOT_DIR / "price_filter_reversed.png"))


def test_negative_minimum_price(driver):
    query = "Show me watches between -50 and 300"
    response = send_query(driver, query)

    assert query in response
    driver.save_screenshot(str(SCREENSHOT_DIR / "price_filter_negative_min.png"))


def test_negative_maximum_price(driver):
    query = "Show me watches between 100 and -20"
    response = send_query(driver, query)

    assert query in response
    driver.save_screenshot(str(SCREENSHOT_DIR / "price_filter_negative_max.png"))

