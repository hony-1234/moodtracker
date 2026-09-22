async function testAlt() {
  const url1 = "https://script.google.com/macros/s/AKfycby3344eSxilpPjvnbAg6hzI58AWB31cKJrAbrGgKUN4oKZ-k4tpb73frJZsryEnvs91Xg/exec";
  console.log("Testing:", url1);
  try {
    const res = await fetch(url1, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        to: "hony@mail.gccps.edu.hk",
        subject: "[Sparkle 測試] 善導小學 Apps Script 測試",
        html: "<p>測試連線</p>"
      }),
      redirect: 'follow'
    });
    console.log("Status:", res.status);
    console.log("Response:", (await res.text()).substring(0, 300));
  } catch (e) {
    console.error("Err:", e);
  }
}

testAlt().then(() => process.exit(0));
