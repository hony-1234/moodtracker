# -*- coding: utf-8 -*-
import os

app_path = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\app.js"

with open(app_path, "r", encoding="utf8") as f:
    content = f.read()

# Locate the messy start and end landmarks
start_landmark = '                    <button class="btn-style secondary" id="shop-clear-selection-btn" st        grid.appendChild(giftCard);\n    });\n}'
end_landmark = '// =========================================================================\n// PORTAL 3: 教師管理獎品庫存頁'

if start_landmark in content and end_landmark in content:
    print("Found landmarks!")
    start_idx = content.find(start_landmark)
    end_idx = content.find(end_landmark)
    
    replacement_code = """                    <button class="btn-style secondary" id="shop-clear-selection-btn" style="background: rgba(239, 68, 68, 0.08); border: 1.5px solid rgba(239, 68, 68, 0.2); color: #dc2626; font-weight: 800; padding: 6px 14px; font-size: 12px; border-radius: 8px;">
                        <i class="fas fa-times-circle"></i> 取消選擇
                    </button>
                ` : ''}
            </div>
            <div class="gifts-grid" id="kiosk-gifts-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px;">
                <!-- 動態注入網格 -->
            </div>
        </div>
    `;

    // 綁定清除按鈕事件
    const clearBtn = document.getElementById('shop-clear-selection-btn');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            state.selectedRedeemGift = null;
            renderAutomatedShopKiosk();
        });
    }

    renderAutomatedGiftsGrid();
    initShopSuccessModalEvents();
}

function renderAutomatedGiftsGrid() {
    const grid = document.getElementById('kiosk-gifts-grid');
    if (!grid) return;

    grid.innerHTML = '';
    const selectedGift = state.selectedRedeemGift;

    state.gifts.forEach(gift => {
        const inStock = gift.stock > 0;
        const isSelected = selectedGift && selectedGift.id === gift.id;
        
        let cardClass = "gift-card";
        let btnText = `點選此寶物 (${gift.cost} ⭐)`;
        let btnIcon = `<i class="fas fa-hand-pointer"></i>`;

        if (!inStock) {
            cardClass += " out-of-stock";
            btnText = "😭 搶光光啦！";
            btnIcon = `<i class="fas fa-ghost"></i>`;
        } else if (isSelected) {
            cardClass += " active";
            btnText = "👉 已選定！立刻刷卡完成";
            btnIcon = `<i class="fas fa-broadcast-tower"></i>`;
        }

        const giftCard = document.createElement('div');
        giftCard.className = cardClass;
        
        // 針對選中的項目給予呼吸金邊和縮放動畫
        if (isSelected) {
            giftCard.style.border = "3px solid #f59e0b";
            giftCard.style.boxShadow = "0 8px 30px rgba(245,158,11,0.35)";
            giftCard.style.animation = "pulse 2s infinite";
        } else {
            giftCard.style.animation = "scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)";
        }

        giftCard.innerHTML = `
            <div class="gift-image-wrapper" style="position: relative; overflow: hidden; border-top-left-radius: 12px; border-top-right-radius: 12px;">
                <img src="${gift.image || 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400'}" alt="${gift.name}" style="width: 100%; height: 160px; object-fit: cover;">
                <div class="gift-cost-badge" style="background: linear-gradient(135deg, #f59e0b, #eab308); color: #fff; font-weight: 800; border-radius: 20px; box-shadow: 0 4px 10px rgba(245,158,11,0.3);">
                    ⭐ ${gift.cost} 星
                </div>
                ${isSelected ? `
                    <div style="position: absolute; top: 8px; left: 8px; background: #10b981; color: #fff; font-size: 10px; font-weight: 800; padding: 4px 8px; border-radius: 8px; box-shadow: 0 2px 6px rgba(16,185,129,0.3); animation: bounce 1s infinite;">
                        ✨ 已鎖定
                    </div>
                ` : ''}
            </div>
            <div class="gift-info" style="padding: 16px;">
                <h4 style="font-size: 15px; font-weight: 800; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${gift.name}</h4>
                <p style="font-size: 12px; color: var(--text-dim); min-height: 36px; line-height: 1.5; margin-top: 4px;">${gift.description || '精選精美學校禮品獎勵。'}</p>
                <div class="gift-meta-row" style="margin-top: 10px; border-top: 1.5px solid rgba(168, 85, 247, 0.12); padding-top: 8px; display: flex; justify-content: space-between; align-items: center;">
                    <span class="gift-stock ${gift.stock <= 3 ? 'low-stock' : ''}" style="font-size: 11px;">
                        🎒 剩餘：<strong>${gift.stock}</strong> 份
                    </span>
                    ${isSelected ? `
                        <span style="font-size: 11px; color: #10b981; font-weight: 800;">👉 請感應學生卡</span>
                    ` : ''}
                </div>
                <button class="gift-redeem-btn" data-gift-id="${gift.id}" ${!inStock ? 'disabled' : ''} style="margin-top: 12px; font-weight: 800; border-radius: 8px; width: 100%; transition: all 0.2s; background: ${isSelected ? 'linear-gradient(135deg, #10b981, #059669)' : 'var(--primary-gradient)'};">
                    ${btnIcon} ${btnText}
                </button>
            </div>
        `;

        if (inStock) {
            giftCard.addEventListener('click', (e) => {
                // 如果點選的是已經選中的，則取消選取
                if (isSelected) {
                    state.selectedRedeemGift = null;
                } else {
                    state.selectedRedeemGift = gift;
                }
                renderAutomatedShopKiosk();
            });
        }

        grid.appendChild(giftCard);
    });
}

// 初始化自助超市兌換成功彈窗的按鈕事件
function initShopSuccessModalEvents() {
    const successModal = document.getElementById('shop-success-modal');
    const closeBtn = document.getElementById('shop-success-close-btn');
    const okBtn = document.getElementById('shop-success-ok-btn');
    
    const dismiss = () => {
        if (successModal) successModal.classList.remove('active');
        if (window.shopSuccessTimeout) {
            clearTimeout(window.shopSuccessTimeout);
            window.shopSuccessTimeout = null;
        }
    };
    
    if (closeBtn) closeBtn.addEventListener('click', dismiss);
    if (okBtn) okBtn.addEventListener('click', dismiss);
}

"""
    
    repaired_content = content[:start_idx] + replacement_code + content[end_idx:]
    with open(app_path, "w", encoding="utf8") as f:
        f.write(repaired_content)
    print("Repaired app.js successfully!")
else:
    print("Could not find landmarks!")
