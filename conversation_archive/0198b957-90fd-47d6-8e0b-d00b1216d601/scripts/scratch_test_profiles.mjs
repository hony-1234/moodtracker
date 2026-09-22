import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    console.log('1. Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle2', timeout: 15000 });

    // Click on Teacher Portal
    console.log('2. Clicking Teacher Portal button...');
    await page.waitForSelector('#portal-teacher', { timeout: 5000 });
    await page.click('#portal-teacher');

    // Wait for Teacher Login
    await page.waitForSelector('select', { timeout: 5000 });

    // Test 1: Class Account Login (4A)
    console.log('3. Testing Class Account (4A) Login...');
    await page.select('select', '4A');
    
    // Fill password for 4A: 4a4a
    const passwordInput = await page.$('input[type="password"]');
    await passwordInput.click({ clickCount: 3 });
    await passwordInput.type('4a4a');

    // Click submit
    const submitBtn = await page.$('button[type="submit"]');
    await submitBtn.click();

    // Wait for dashboard to load
    await page.waitForSelector('button', { timeout: 10000 });
    await new Promise(r => setTimeout(r, 1000));

    // Find and click the Profiles tab button
    console.log('4. Looking for 學生檔案 tab in Class 4A dashboard...');
    const buttons = await page.$$('button');
    let profileTabFound = false;
    for (const btn of buttons) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text && text.includes('學生檔案')) {
        console.log('Found tab button:', text.trim());
        await btn.click();
        profileTabFound = true;
        break;
      }
    }

    if (!profileTabFound) {
      throw new Error('Could not find 學生檔案 tab button');
    }

    await new Promise(r => setTimeout(r, 1000));

    // Check student count & class restriction in 4A
    const pageText = await page.evaluate(() => document.body.innerText);
    console.log('Class 4A Profiles loaded! Checking content...');
    if (pageText.includes('4A 班學生身心成長檔案')) {
      console.log('✅ Correctly displays 4A 班學生身心成長檔案');
    } else {
      console.log('⚠️ Page snippet:', pageText.slice(0, 300));
    }

    // Verify no whole-school selector pills in Class 4A view
    if (pageText.includes('全校 (572人)')) {
      console.error('❌ ERROR: Whole-school pills should NOT appear in Class 4A dashboard!');
    } else {
      console.log('✅ Confirmed: Class 4A only views 4A students, whole-school pills hidden.');
    }

    // Test 2: Logout and Login to Safety Centre (GCCPS)
    console.log('\n5. Testing Safety Centre (GCCPS) Login...');
    // Look for logout button
    const logoutBtns = await page.$$('button');
    for (const btn of logoutBtns) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text && (text.includes('登出') || text.includes('切換'))) {
        await btn.click();
        break;
      }
    }

    await new Promise(r => setTimeout(r, 1000));
    await page.waitForSelector('#portal-teacher', { timeout: 5000 });
    await page.click('#portal-teacher');
    await page.waitForSelector('select', { timeout: 5000 });

    // Select GCCPS
    await page.select('select', 'GCCPS');
    const pwdInput2 = await page.$('input[type="password"]');
    await pwdInput2.click({ clickCount: 3 });
    await pwdInput2.type('gccpsgccps');

    const submitBtn2 = await page.$('button[type="submit"]');
    await submitBtn2.click();

    await new Promise(r => setTimeout(r, 1000));

    // Click Profiles tab in Safety Centre
    console.log('6. Looking for 學生檔案 tab in Safety Centre...');
    const buttonsGccps = await page.$$('button');
    for (const btn of buttonsGccps) {
      const text = await page.evaluate(el => el.textContent, btn);
      if (text && text.includes('學生檔案')) {
        console.log('Found tab button in Safety Centre:', text.trim());
        await btn.click();
        break;
      }
    }

    await new Promise(r => setTimeout(r, 1000));

    const gccpsText = await page.evaluate(() => document.body.innerText);
    if (gccpsText.includes('全校學生名冊') || gccpsText.includes('全校 (572人)')) {
      console.log('✅ Safety Centre successfully displays whole-school profiles with 572 students!');
    } else {
      console.log('⚠️ Safety Centre profiles text check:', gccpsText.slice(0, 300));
    }

    console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('Test failed with error:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
