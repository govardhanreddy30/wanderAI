/**
 * WanderAI - Baseline / Load Testing Script (ES Module Compatible)
 * Simulates 100 concurrent users for 1 minute against WanderAI backend APIs.
 * Measures Requests per Second (RPS), Average, Min, and Max Response Times.
 */

import http from 'http';

const TARGET_URL = 'http://localhost:3000/api/health';
const CONCURRENT_USERS = 100;
const DURATION_MS = 60 * 1000; // 1 minute

let totalRequests = 0;
let successRequests = 0;
let failedRequests = 0;
const responseTimes = [];

let activeWorkers = 0;
let isRunning = true;

async function makeRequest() {
    return new Promise((resolve) => {
        const startTime = Date.now();
        const req = http.get(TARGET_URL, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                const duration = Date.now() - startTime;
                responseTimes.push(duration);
                totalRequests++;
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    successRequests++;
                } else {
                    failedRequests++;
                }
                resolve();
            });
        });

        req.on('error', () => {
            const duration = Date.now() - startTime;
            responseTimes.push(duration);
            totalRequests++;
            failedRequests++;
            resolve();
        });

        req.end();
    });
}

async function virtualUserWorker() {
    while (isRunning) {
        await makeRequest();
    }
    activeWorkers--;
}

async function runLoadTest() {
    console.log(`\n🚀 Starting WanderAI Baseline Load Test...`);
    console.log(`• Target URL: ${TARGET_URL}`);
    console.log(`• Concurrent Virtual Users: ${CONCURRENT_USERS}`);
    console.log(`• Test Duration: ${DURATION_MS / 1000} seconds\n`);

    const startTime = Date.now();

    // Spawn 100 concurrent virtual users
    for (let i = 0; i < CONCURRENT_USERS; i++) {
        activeWorkers++;
        virtualUserWorker();
    }

    // Stop after 1 minute
    setTimeout(() => {
        isRunning = false;
    }, DURATION_MS);

    // Poll until all workers finish
    while (activeWorkers > 0) {
        await new Promise(r => setTimeout(r, 500));
    }

    const totalDurationSec = (Date.now() - startTime) / 1000;
    const rps = (totalRequests / totalDurationSec).toFixed(2);

    let minTime = responseTimes.length > 0 ? Math.min(...responseTimes) : 0;
    let maxTime = responseTimes.length > 0 ? Math.max(...responseTimes) : 0;
    let avgTime = responseTimes.length > 0 ? (responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(2) : 0;

    console.log(`\n========================================`);
    console.log(`📊 WANDERAI LOAD TEST RESULTS SUMMARY`);
    console.log(`========================================`);
    console.log(`• Total Requests Sent : ${totalRequests}`);
    console.log(`• Successful Requests : ${successRequests}`);
    console.log(`• Failed Requests     : ${failedRequests}`);
    console.log(`• Test Duration       : ${totalDurationSec.toFixed(2)} seconds`);
    console.log(`• Requests Per Second : ${rps} req/sec`);
    console.log(`----------------------------------------`);
    console.log(`⏱️  RESPONSE TIME METRICS`);
    console.log(`• Average Response Time : ${avgTime}ms`);
    console.log(`• Minimum Response Time : ${minTime}ms`);
    console.log(`• Maximum Response Time : ${maxTime}ms`);
    console.log(`========================================\n`);
}

runLoadTest();
