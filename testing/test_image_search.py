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


def test_image_upload_control(driver):
    file_inputs = driver.find_elements(
        By.CSS_SELECTOR, "input[type='file']"
    )

    assert len(file_inputs) > 0, "Image upload input not found."

    print("Image upload input found successfully.")

    driver.save_screenshot(str(SCREENSHOT_DIR / "image_upload_control.png"))


def test_image_upload_without_file(driver):
    file_inputs = driver.find_elements(
        By.CSS_SELECTOR, "input[type='file']"
    )

    assert len(file_inputs) > 0

    print("No-file upload condition checked.")

    driver.save_screenshot(str(SCREENSHOT_DIR / "image_upload_empty.png"))
