const fs = require('fs');
const { execSync } = require('child_process');

const logoBase64 = fs.readFileSync('f:/Khyber Shinwari Tikka/frontend/public/images/logo.png').toString('base64');

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
  
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Manrope', -apple-system, sans-serif;
    background: #111111;
    color: #252321;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    padding: 24px;
  }
  
  .card {
    width: 900px;
    background: #FFFFFF;
    border-radius: 24px;
    overflow: hidden;
    box-shadow: 0 25px 70px rgba(0,0,0,0.5);
    border: 2px solid #EAEAEA;
    display: flex;
    flex-direction: column;
  }
  
  .header {
    background: linear-gradient(135deg, #A92F24 0%, #C83D2D 60%, #D84838 100%);
    padding: 32px 40px;
    color: #FFFFFF;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  
  .brand-group {
    display: flex;
    align-items: center;
    gap: 18px;
  }
  
  .logo-box {
    width: 68px;
    height: 68px;
    background: #FFFFFF;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px;
    box-shadow: 0 8px 20px rgba(0,0,0,0.25);
  }
  
  .logo-box img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
  
  .title-group h1 {
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin-bottom: 3px;
  }
  
  .title-group p {
    font-size: 13.5px;
    color: #FBE9E6;
    font-weight: 500;
  }
  
  .badge {
    background: rgba(255,255,255,0.18);
    border: 1px solid rgba(255,255,255,0.4);
    padding: 7px 16px;
    border-radius: 100px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
  }
  
  .content {
    padding: 32px 40px;
    background: #FFFFFF;
  }
  
  .subtitle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 22px;
    padding-bottom: 14px;
    border-bottom: 1.5px solid #F8F2E8;
  }
  
  .subtitle-row h2 {
    font-size: 19px;
    font-weight: 800;
    color: #252321;
  }
  
  .scope-pill {
    background: #FBE9E6;
    color: #C83D2D;
    font-size: 11.5px;
    font-weight: 800;
    padding: 4px 12px;
    border-radius: 100px;
    text-transform: uppercase;
  }
  
  .bullets-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 22px;
  }
  
  .bullet-item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    background: #FAF8F5;
    border: 1px solid #EAEAEA;
    padding: 14px 16px;
    border-radius: 14px;
  }
  
  .num-circle {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: #C83D2D;
    color: #FFFFFF;
    font-weight: 800;
    font-size: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  
  .bullet-text h3 {
    font-size: 14px;
    font-weight: 700;
    color: #252321;
    margin-bottom: 3px;
    line-height: 1.25;
  }
  
  .bullet-text p {
    font-size: 11.8px;
    color: #77716A;
    line-height: 1.45;
  }
  
  .footer {
    background: #F8F2E8;
    padding: 18px 40px;
    border-top: 1px solid #EAEAEA;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  
  .footer-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .footer-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #16A34A;
  }
  
  .footer-left span {
    font-size: 12.5px;
    font-weight: 700;
    color: #252321;
  }
  
  .footer-right {
    font-size: 12px;
    color: #77716A;
    font-weight: 600;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="brand-group">
        <div class="logo-box">
          <img src="data:image/png;base64,${logoBase64}" alt="Khyber Shinwari Tikka" />
        </div>
        <div class="title-group">
          <h1>Khyber Shinwari Tikka</h1>
          <p>Official Digital Food Ordering Web Application</p>
        </div>
      </div>
      <div class="badge">Frontend Scope</div>
    </div>
    
    <div class="content">
      <div class="subtitle-row">
        <h2>What We Will Deliver (Client Deliverables)</h2>
        <span class="scope-pill">10 Core Features</span>
      </div>
      
      <div class="bullets-grid">
        <div class="bullet-item">
          <div class="num-circle">01</div>
          <div class="bullet-text">
            <h3>Modern Responsive Food Web App</h3>
            <p>Fast, smooth ordering experience optimized for all mobile phones, tablets, and laptops without app downloads.</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">02</div>
          <div class="bullet-text">
            <h3>Interactive Menu & Categories</h3>
            <p>Visual categories (Karahi, Charcoal BBQ, Pulao, Tandoor) with instant search, category tabs, and clean food photography.</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">03</div>
          <div class="bullet-text">
            <h3>Portions & Size Selection</h3>
            <p>Customers can easily select dish weights & portions (Half KG, 1 KG, Single/Double Platter) with instant price updates.</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">04</div>
          <div class="bullet-text">
            <h3>Dish Customization & Extras</h3>
            <p>Add-on choices modal: extra bone marrow (nalli), desi ghee tadka, fresh salad, raita, and spice level selection.</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">05</div>
          <div class="bullet-text">
            <h3>Drinks & Naan Pairing Upsells</h3>
            <p>Smart recommendations for traditional lassis (Sweet/Namkeen), mint margaritas, soft drinks, and clay-oven naans.</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">06</div>
          <div class="bullet-text">
            <h3>Family Deals & Bundles Section</h3>
            <p>Dedicated section for family feasts, BBQ platters, and lunch combos with highlighted bundle savings.</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">07</div>
          <div class="bullet-text">
            <h3>Live Sticky Cart & Floating Tray</h3>
            <p>Persistent bottom cart bar with animated item feedback, quantity adjustments (+/-), and real-time total bill calculation.</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">08</div>
          <div class="bullet-text">
            <h3>Simple Mobile-First Checkout</h3>
            <p>Quick checkout capturing customer name, contact phone number, delivery address, and cooking/delivery instructions.</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">09</div>
          <div class="bullet-text">
            <h3>Localized Payment Methods UI</h3>
            <p>Built-in support for Cash on Delivery (COD) and EasyPaisa manual verification (account details & TRX ID input).</p>
          </div>
        </div>
        
        <div class="bullet-item">
          <div class="num-circle">10</div>
          <div class="bullet-text">
            <h3>Digital Receipt & Order Confirmation</h3>
            <p>Clear confirmation screen with unique Order ID, itemized order summary, estimated preparation time, and WhatsApp help.</p>
          </div>
        </div>
      </div>
    </div>
    
    <div class="footer">
      <div class="footer-left">
        <span class="footer-dot"></span>
        <span>Designed & Developed for Khyber Shinwari Tikka</span>
      </div>
      <div class="footer-right">100% Mobile & Desktop Responsive</div>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync('f:/Khyber Shinwari Tikka/document/deliverables_card.html', htmlContent, 'utf8');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outputPath = 'f:/Khyber Shinwari Tikka/document/Khyber_Shinwari_Frontend_Deliverables.png';

try {
  execSync(`"${chromePath}" --headless --disable-gpu --screenshot="${outputPath}" --window-size=960,1050 "file:///f:/Khyber Shinwari Tikka/document/deliverables_card.html"`);
  console.log('SUCCESS: Image created at:', outputPath);
} catch (e) {
  console.error('Error:', e.message);
}
