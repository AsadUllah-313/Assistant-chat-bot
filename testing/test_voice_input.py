from pathlib import Path

SCREENSHOT_DIR = Path(__file__).resolve().parent / 'screenshots'
SCREENSHOT_DIR.mkdir(exist_ok=True)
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

    wait = WebDriverWait(browser, 20)

    launcher = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//*[contains(text(), '💬')]")
        )
    )
    browser.execute_script("arguments[0].click();", launcher)

    wait.until(
        EC.presence_of_element_located(
            (By.CSS_SELECTOR, "input[placeholder='Message...']")
        )
    )

    yield browser
    browser.quit()


def test_voice_button_visible(driver):
    voice_button = WebDriverWait(driver, 15).until(
        EC.presence_of_element_located(
            (By.XPATH, "//*[contains(text(), '🎤')]")
        )
    )

    assert voice_button.is_displayed()
    driver.save_screenshot(str(SCREENSHOT_DIR / "voice_button_visible.png"))
    print("Voice input button found successfully.")


def test_voice_button_click(driver):
    voice_button = WebDriverWait(driver, 15).until(
        EC.element_to_be_clickable(
            (By.XPATH, "//*[contains(text(), '🎤')]")
        )
    )

    driver.execute_script("arguments[0].click();", voice_button)
    driver.save_screenshot(str(SCREENSHOT_DIR / "voice_button_clicked.png"))
    print("Voice button clicked successfully.")