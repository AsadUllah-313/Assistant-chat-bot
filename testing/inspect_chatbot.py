from pathlib import Path

SCREENSHOT_DIR = Path(__file__).resolve().parent / 'screenshots'
SCREENSHOT_DIR.mkdir(exist_ok=True)

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

URL = "https://assistant-chat-bot-ten.vercel.app/widget"

driver = webdriver.Chrome()

try:
    driver.maximize_window()
    driver.get(URL)

    wait = WebDriverWait(driver, 20)

    wait.until(
        lambda d: len(d.find_elements(By.TAG_NAME, "button")) > 0
    )

    # Click chatbot bubble
    buttons = driver.find_elements(By.TAG_NAME, "button")
    buttons[-1].click()

    # Wait for chat interface
    wait.until(
        lambda d: len(d.find_elements(
            By.CSS_SELECTOR, "input, textarea"
        )) > 0
    )

    print("\n========== CHAT INPUTS ==========")

    for element in driver.find_elements(
        By.CSS_SELECTOR, "input, textarea"
    ):
        print({
            "tag": element.tag_name,
            "placeholder": element.get_attribute("placeholder"),
            "type": element.get_attribute("type")
        })

    print("\n========== CHAT BUTTONS ==========")

    for element in driver.find_elements(By.TAG_NAME, "button"):
        print({
            "text": element.text,
            "aria": element.get_attribute("aria-label")
        })

    driver.save_screenshot(str(SCREENSHOT_DIR / "chatbot_opened.png"))
    print("\nChatbot opened and screenshot saved!")

finally:
    driver.quit()
