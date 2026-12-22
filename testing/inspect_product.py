from pathlib import Path

SCREENSHOT_DIR = Path(__file__).resolve().parent / 'screenshots'
SCREENSHOT_DIR.mkdir(exist_ok=True)

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

driver = webdriver.Chrome()
driver.maximize_window()
driver.get("https://assistant-chat-bot-ten.vercel.app/widget")

wait = WebDriverWait(driver, 30)

try:
    wait.until(EC.presence_of_element_located((By.TAG_NAME, "body")))

    emoji = "\U0001F4AC"
    buttons = driver.find_elements(
        By.XPATH, f"//button[contains(., '{emoji}')]"
    )

    for button in reversed(buttons):
        if button.is_displayed():
            driver.execute_script("arguments[0].click();", button)
            break

    wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "input[placeholder='Message...']")
        )
    )

    print("\n========== CHATBOT PAGE TEXT ==========")
    print(driver.find_element(By.TAG_NAME, "body").text)

    print("\n========== INPUT FIELDS ==========")
    for item in driver.find_elements(By.TAG_NAME, "input"):
        if item.is_displayed():
            print({
                "placeholder": item.get_attribute("placeholder"),
                "type": item.get_attribute("type")
            })

    print("\n========== VISIBLE BUTTONS ==========")
    for button in driver.find_elements(By.TAG_NAME, "button"):
        if button.is_displayed():
            print(button.text)

    driver.save_screenshot(str(SCREENSHOT_DIR / "product_search_inspection.png"))
    input("\nInspect complete. Press Enter to close browser...")

finally:
    driver.quit()
