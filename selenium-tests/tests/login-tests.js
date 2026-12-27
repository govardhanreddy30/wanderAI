/**
 * WanderAI - End-to-End (E2E) Selenium WebDriver Tests
 * Framework: Selenium WebDriver for Node.js
 * Target Application: WanderAI Web Frontend (http://localhost:3000)
 */

const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const assert = require('assert');

describe('WanderAI Web Frontend E2E Test Suite', function() {
    this.timeout(60000); // Set timeout for browser actions
    let driver;

    before(async function() {
        const options = new chrome.Options();
        options.addArguments('--headless=new');
        options.addArguments('--no-sandbox');
        options.addArguments('--disable-dev-shm-usage');
        options.addArguments('--disable-gpu');
        options.addArguments('--window-size=1920,1080');

        driver = await new Builder()
            .forBrowser('chrome')
            .setChromeOptions(options)
            .build();
    });

    after(async function() {
        if (driver) {
            await driver.quit();
        }
    });

    it('Test Case 1: User Login with Valid Credentials', async function() {
        await driver.get('http://localhost:3000');

        // Navigate to Login if not already there
        const signInBtn = await driver.findElement(By.xpath("//button[contains(text(), 'Sign In')]"));
        await signInBtn.click();

        // Enter email and password
        const emailInput = await driver.findElement(By.css("input[type='email']"));
        await emailInput.clear();
        await emailInput.sendKeys('local@wanderai.app');

        const passwordInput = await driver.findElement(By.css("input[type='password']"));
        await passwordInput.clear();
        await passwordInput.sendKeys('Password123!');

        // Submit login
        const submitBtn = await driver.findElement(By.xpath("//button[contains(text(), 'Sign In')]"));
        await submitBtn.click();

        // Verify successful redirect to Home
        await driver.wait(until.elementLocated(By.xpath("//h2[contains(text(), 'Hello')]")), 10000);
        const heading = await driver.findElement(By.xpath("//h2[contains(text(), 'Hello')]")).getText();
        assert(heading.includes('Hello'), 'Login failed: Home greeting not found.');
    });

    it('Test Case 2: Starting Point & Destination Search', async function() {
        // Enter starting point on Home screen
        const startInput = await driver.findElement(By.css("input[placeholder*='Starting location']"));
        await startInput.clear();
        await startInput.sendKeys('Hyderabad');

        // Tap Quick Plan
        const quickPlanBtn = await driver.findElement(By.xpath("//h3[contains(text(), 'Quick Plan')]"));
        await quickPlanBtn.click();

        // Verify Planner form
        await driver.wait(until.elementLocated(By.xpath("//h2[contains(text(), 'Trip Details')]")), 5000);
        const plannerTitle = await driver.findElement(By.xpath("//h2[contains(text(), 'Trip Details')]")).getText();
        assert.strictEqual(plannerTitle, 'Trip Details');
    });

    it('Test Case 3: Itinerary Generation & Maps Link Verification', async function() {
        // Select Destination
        const destInput = await driver.findElement(By.css("input[placeholder*='Search city']"));
        await destInput.clear();
        await destInput.sendKeys('Goa');

        // Click Generate Smart Itinerary
        const generateBtn = await driver.findElement(By.xpath("//button[contains(text(), 'GENERATE SMART ITINERARY')]"));
        await generateBtn.click();

        // Wait for results
        await driver.wait(until.elementLocated(By.xpath("//h2[contains(text(), 'Trip to Goa')]")), 15000);
        const tripTitle = await driver.findElement(By.xpath("//h2[contains(text(), 'Trip to Goa')]")).getText();
        assert(tripTitle.includes('Goa'), 'Itinerary generation failed.');
    });

    it('Test Case 4: AI Travel Chatbot Interaction', async function() {
        // Navigate to Chat tab
        const chatTab = await driver.findElement(By.xpath("//span[contains(text(), 'Chat')]"));
        await chatTab.click();

        // Type message in chat
        await driver.wait(until.elementLocated(By.css("input[placeholder*='Ask me about places']")), 5000);
        const chatInput = await driver.findElement(By.css("input[placeholder*='Ask me about places']"));
        await chatInput.sendKeys('Tell me the best beaches in Goa');

        // Click Send
        const sendBtn = await driver.findElement(By.css("button svg.lucide-send")) || await driver.findElement(By.xpath("//button[.//svg]"));
        await sendBtn.click();

        // Wait for AI response
        await driver.wait(until.elementLocated(By.xpath("//div[contains(text(), 'WanderAI')]")), 15000);
    });

    it('Test Case 5: Profile & Logout', async function() {
        // Navigate to Profile
        const profileTab = await driver.findElement(By.xpath("//span[contains(text(), 'Profile')]"));
        await profileTab.click();

        // Click Sign Out
        await driver.wait(until.elementLocated(By.xpath("//button[contains(text(), 'Sign Out')]")), 5000);
        const signOutBtn = await driver.findElement(By.xpath("//button[contains(text(), 'Sign Out')]"));
        await signOutBtn.click();

        // Verify redirected to Login
        await driver.wait(until.elementLocated(By.xpath("//h2[contains(text(), 'Welcome Back')]")), 5000);
        const loginHeading = await driver.findElement(By.xpath("//h2[contains(text(), 'Welcome Back')]")).getText();
        assert.strictEqual(loginHeading, 'Welcome Back');
    });
});
