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


def ask_question(driver, question):
    wait = WebDriverWait(driver, 60)

    chat_input = wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "input[placeholder='Message...']")
        )
    )

    chat_input.send_keys(question)

    send = driver.find_element(
        By.XPATH, "//button[contains(., '➤')]"
    )
    driver.execute_script("arguments[0].click();", send)

    wait.until(
        lambda d: question in d.find_element(By.TAG_NAME, "body").text
    )

    time.sleep(12)

    response = driver.find_element(By.TAG_NAME, "body").text
    print("\nQUESTION:", question)
    print("RESPONSE:", response)

    return response


def test_faq_shipping(driver):
    response = ask_question(
        driver, "What is your shipping policy?"
    )
    assert "What is your shipping policy?" in response
    driver.save_screenshot(str(SCREENSHOT_DIR / "faq_shipping.png"))


def test_faq_returns(driver):
    response = ask_question(
        driver, "What is your return policy?"
    )
    assert "What is your return policy?" in response
    driver.save_screenshot(str(SCREENSHOT_DIR / "faq_returns.png"))


def test_urdu_language(driver):
    response = ask_question(
        driver, "Aap ki shipping policy kya hai?"
    )
    assert "Aap ki shipping policy kya hai?" in response
    driver.save_screenshot(str(SCREENSHOT_DIR / "faq_urdu.png"))
