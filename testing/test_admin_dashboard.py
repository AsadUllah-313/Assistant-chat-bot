from pathlib import Path

SCREENSHOT_DIR = Path(__file__).resolve().parent / 'screenshots'
SCREENSHOT_DIR.mkdir(exist_ok=True)

import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

URL = "https://assistant-chat-bot-ten.vercel.app/admin"


@pytest.fixture
def driver():
    browser = webdriver.Chrome()
    browser.maximize_window()
    browser.get(URL)

    WebDriverWait(browser, 20).until(
        EC.presence_of_element_located(
            (By.XPATH, "//*[contains(text(), 'Bot Settings')]")
        )
    )

    yield browser
    browser.quit()


def test_admin_dashboard_loads(driver):
    assert "Bot Settings" in driver.find_element(
        By.TAG_NAME, "body"
    ).text

    driver.save_screenshot(str(SCREENSHOT_DIR / "admin_dashboard.png"))
    print("Admin dashboard loaded successfully.")


def test_admin_settings_controls(driver):
    controls = driver.find_elements(
        By.CSS_SELECTOR, "input, textarea, select"
    )

    assert len(controls) >= 4

    save_button = driver.find_element(
        By.XPATH, "//button[contains(., 'Save Settings')]"
    )

    assert save_button.is_displayed()

    driver.save_screenshot(str(SCREENSHOT_DIR / "admin_settings_controls.png"))
    print("Admin settings controls found.")


def test_admin_auto_detect_button(driver):
    button = driver.find_element(
        By.XPATH,
        "//button[contains(., 'Auto-detect from my catalog')]"
    )

    assert button.is_displayed()
    print("Auto-detect button found.")
