from pathlib import Path

SCREENSHOT_DIR = Path(__file__).resolve().parent / 'screenshots'
SCREENSHOT_DIR.mkdir(exist_ok=True)

import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


URL = "https://assistant-chat-bot-ten.vercel.app/widget"


def open_chat(driver, wait):
    driver.get(URL)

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

    return wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "input[placeholder='Message...']")
        )
    )


def send_message(driver, wait, chat_input, query):
    chat_input.send_keys(query)

    try:
        send_button = wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, "button[aria-label='Send']")
            )
        )
    except Exception:
        send_button = wait.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//button[contains(., '➤')]")
            )
        )

    driver.execute_script(
        "arguments[0].click();", send_button
    )

    wait.until(
        lambda d: query in d.find_element(
            By.TAG_NAME, "body"
        ).text
    )


def test_product_search():
    driver = webdriver.Chrome()
    driver.maximize_window()
    wait = WebDriverWait(driver, 60)

    try:
        chat_input = open_chat(driver, wait)

        query = "Show me black shoes"
        send_message(driver, wait, chat_input, query)

        time.sleep(15)

        print("\n========== PRODUCT SEARCH RESULT ==========")
        print(driver.find_element(By.TAG_NAME, "body").text)

        driver.save_screenshot(str(SCREENSHOT_DIR / "product_search_valid.png"))
        print("Screenshot saved: product_search_valid.png")

    finally:
        driver.quit()


def test_product_search_no_match():
    driver = webdriver.Chrome()
    driver.maximize_window()
    wait = WebDriverWait(driver, 60)

    try:
        chat_input = open_chat(driver, wait)

        query = "Do you sell xyznonexistentproduct123?"
        send_message(driver, wait, chat_input, query)

        time.sleep(15)

        print("\n========== NO MATCH RESULT ==========")
        print(driver.find_element(By.TAG_NAME, "body").text)

        driver.save_screenshot(str(SCREENSHOT_DIR / "product_search_no_match.png"))

    finally:
        driver.quit()


def test_product_search_empty():
    driver = webdriver.Chrome()
    driver.maximize_window()
    wait = WebDriverWait(driver, 60)

    try:
        chat_input = open_chat(driver, wait)

        assert chat_input.get_attribute("value") == ""

        driver.save_screenshot(str(SCREENSHOT_DIR / "product_search_empty.png"))
        print("Empty product search input checked.")

    finally:
        driver.quit()


def test_product_search_descriptive_query():
    driver = webdriver.Chrome()
    driver.maximize_window()
    wait = WebDriverWait(driver, 60)

    try:
        chat_input = open_chat(driver, wait)

        query = "Find me a black leather watch"
        send_message(driver, wait, chat_input, query)

        time.sleep(15)

        print("\n========== DESCRIPTIVE SEARCH RESULT ==========")
        print(driver.find_element(By.TAG_NAME, "body").text)

        driver.save_screenshot(str(SCREENSHOT_DIR / "product_search_descriptive.png"))
        print("Screenshot saved: product_search_descriptive.png")

    finally:
        driver.quit()

def test_product_search_long_query():
    driver = webdriver.Chrome()
    driver.maximize_window()
    wait = WebDriverWait(driver, 60)

    try:
        chat_input = open_chat(driver, wait)

        query = (
            "I am looking for a stylish black leather watch "
            "with a premium design, comfortable strap, "
            "good quality material, and an affordable price. "
            "Please show me the best available option."
        )

        send_message(driver, wait, chat_input, query)

        time.sleep(15)

        print("\n========== LONG QUERY RESULT ==========")
        print(driver.find_element(By.TAG_NAME, "body").text)

        driver.save_screenshot(str(SCREENSHOT_DIR / "product_search_long_query.png"))
        print("Screenshot saved: product_search_long_query.png")

    finally:
        driver.quit()