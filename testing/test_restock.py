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


def test_restock_notification_query(driver):
    message = "Can you notify me when a product is back in stock?"

    input_box = driver.find_element(
        By.CSS_SELECTOR, "input[placeholder='Message...']"
    )
    input_box.send_keys(message)

    send_button = driver.find_element(
        By.XPATH, "//*[contains(text(), '➤')]"
    )
    driver.execute_script("arguments[0].click();", send_button)

    WebDriverWait(driver, 30).until(
        lambda d: message in d.find_element(By.TAG_NAME, "body").text
    )

    driver.save_screenshot(str(SCREENSHOT_DIR / "restock_notification_query.png"))
    print("Restock notification query submitted.")


def test_restock_empty_input(driver):
    input_box = driver.find_element(
        By.CSS_SELECTOR, "input[placeholder='Message...']"
    )

    assert input_box.get_attribute("value") == ""

    driver.save_screenshot(str(SCREENSHOT_DIR / "restock_empty_input.png"))
    print("Empty restock query condition checked.")