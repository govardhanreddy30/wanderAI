/**
 * WanderAI - Android App End-to-End (E2E) Testing with Appium & WebdriverIO
 * Target: WanderAI Android App (com.travelapp.ai)
 */

const remote = require('webdriverio').remote;
const assert = require('assert');

const opts = {
    hostname: 'localhost',
    port: 4723,
    path: '/',
    capabilities: {
        platformName: 'Android',
        platformVersion: '14.0',
        deviceName: 'Android Emulator',
        app: 'C:/Users/D.MANJUNATH REDDY/Downloads/WanderAI_Gradle_Fixed/app/build/outputs/apk/debug/app-debug.apk',
        appPackage: 'com.travelapp.ai',
        appActivity: 'com.travelapp.MainActivity',
        automationName: 'UiAutomator2',
        noReset: false
    }
};

async function runMobileAppTests() {
    console.log("Initializing Appium WebDriver session on port 4723...");
    let client;
    try {
        client = await remote(opts);
    } catch (connectionError) {
        console.error("\n❌ CONNECTION ERROR: Unable to connect to Appium server at http://localhost:4723/");
        console.error("Please make sure the Appium server is running by executing: 'appium' in another terminal.\n");
        throw connectionError;
    }

    try {
        console.log("Running Test 1: App Launch & Login Screen Verification");
        await client.pause(3000);
        const loginTitle = await client.$("//android.widget.TextView[@text='Welcome Back']");
        assert(await loginTitle.isDisplayed(), "Login screen failed to load.");

        console.log("Running Test 2: Email Sign In");
        const emailField = await client.$("//android.widget.EditText[@text='local@wanderai.app' or contains(@text, 'email')]");
        await emailField.setValue('local@wanderai.app');

        const passwordField = await client.$("//android.widget.EditText[contains(@text, '••••')]");
        await passwordField.setValue('Password123!');

        const signInBtn = await client.$("//android.widget.Button[@text='Sign In']");
        await signInBtn.click();
        await client.pause(4000);

        console.log("Running Test 3: Home Screen & Starting Point");
        const greeting = await client.$("//android.widget.TextView[contains(@text, 'Hello')]");
        assert(await greeting.isDisplayed(), "Home screen greeting not found after login.");

        console.log("Running Test 4: Quick Plan Navigation");
        const quickPlan = await client.$("//android.widget.TextView[contains(@text, 'Quick Plan')]");
        await quickPlan.click();
        await client.pause(2000);

        const tripDetailsHeader = await client.$("//android.widget.TextView[@text='Trip Details']");
        assert(await tripDetailsHeader.isDisplayed(), "Trip Planner screen not loaded.");

        console.log("🎉 All Appium Mobile E2E Tests Passed Successfully!");
    } catch (err) {
        console.error("Appium Test Execution Failed:", err);
    } finally {
        if (client) {
            await client.deleteSession();
        }
    }
}

runMobileAppTests();
