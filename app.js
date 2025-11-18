// ------------------ CONFIG --------------------
let currentCategory = null;
let currentLanguage = "vi";

import { createClient } from "https://esm.sh/@supabase/supabase-js";

const supabaseUrl = "https://zrxozrqscpofbyxsjppf.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyeG96cnFzY3BvZmJ5eHNqcHBmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMzNTY0NzYsImV4cCI6MjA3ODkzMjQ3Nn0.fnuNSPyL2PSVsQarN672U7qBmOQ0WiZ_R0qTYGXqYQE";
const supabase = createClient(supabaseUrl, supabaseKey);

// ------------------ DATA --------------------
let menuData = {};
let categories = [];
let config = {};
const emptyText = {
    vi: {
        title: "Hiện chưa có món trong mục này",
        subtitle: "Vui lòng chọn danh mục khác hoặc quay lại sau."
    },
    en: {
        title: "No items available in this category",
        subtitle: "Please choose another category or try again later."
    },
    ko: {
        title: "이 카테고리에 메뉴가 없습니다",
        subtitle: "다른 카테고리를 선택하거나 나중에 다시 시도해주세요."
    },
    zh: {
        title: "此分类暂无菜品",
        subtitle: "请选择其他分类或稍后再试。"
    }
};

const statusText = {
    vi: { available: "Còn hàng", unavailable: "Hết hàng" },
    en: { available: "Available", unavailable: "Sold Out" },
    ko: { available: "재고 있음", unavailable: "품절" },
    zh: { available: "有货", unavailable: "无货" }
};

// ------------------ LOAD RESTAURANT INFO --------------------
async function loadRestaurantInfo() {
    const { data, error } = await supabase
        .from("restaurant_info")
        .select("*")
        .single();

    if (!error && data) {
        config = data;

        updateRestaurantText(); // chạy render đa ngôn ngữ
    }
}

// Hàm updateRestaurantText() để đổi ngôn ngữ
function updateRestaurantText() {
    const lang = currentLanguage;

    document.getElementById("restaurant-name").textContent = config.restaurant_name;

    document.getElementById("welcome-message").textContent =
        config["welcome_" + lang];

    document.getElementById("tagline").textContent =
        config["tagline_" + lang];

    document.getElementById("category-title").textContent =
        config["category_title_" + lang];
}


// ------------------ LOAD CATEGORIES --------------------
async function loadCategories() {
    const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("order_index", { ascending: true });

    if (error) {
        console.error(error);
        return;
    }

    categories = data;
    currentCategory = categories[0]?.slug; // set mặc định

    renderCategories();
}

// ------------------ RENDER CATEGORY BUTTONS --------------------
function renderCategories() {
    const container = document.getElementById("categorySlider");

    container.innerHTML = categories.map((cat, index) => `
        <button class="category-item ${index === 0 ? "active" : ""}"
                data-category="${cat.slug}">
            ${cat["name_" + currentLanguage]}
        </button>
    `).join("");

    setupCategoryClickEvents();
}

// ------------------ CATEGORY CLICK --------------------
function setupCategoryClickEvents() {
    document.querySelectorAll(".category-item").forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll(".category-item")
                .forEach(i => i.classList.remove("active"));

            btn.classList.add("active");
            currentCategory = btn.dataset.category;
            renderMenu();
        };
    });
}

// ------------------ LOAD MENU ITEMS --------------------
async function loadMenuData() {
    const { data, error } = await supabase.from("menu_items").select("*");

    if (error) return console.error(error);

    menuData = {};
    data.forEach(item => {
        if (!menuData[item.category]) menuData[item.category] = [];

        menuData[item.category].push({
            id: item.id,
            name: {
                vi: item.name_vi,
                en: item.name_en,
                ko: item.name_ko,
                zh: item.name_zh
            },
            description: {
                vi: item.desc_vi,
                en: item.desc_en,
                ko: item.desc_ko,
                zh: item.desc_zh
            },
            price: item.price,
            available: item.available,
            emoji: item.emoji,
            imageClass: item.image_class,
            imageUrl: item.image_url
        });
    });

    renderMenu();
}

// ------------------ RENDER MENU GRID --------------------
function renderMenu() {
    const items = menuData[currentCategory] || [];
    const grid = document.getElementById("menuGrid");

    if (items.length === 0) {
    const lang = currentLanguage || "vi";  

    grid.innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">🍽️</div>
            <p class="empty-title">${emptyText[lang].title}</p>
            <p class="empty-subtitle">${emptyText[lang].subtitle}</p>
        </div>
    `;
    return;
}

    grid.innerHTML = items.map(item => `
    <div class="menu-card" onclick="openModal(${item.id})">
        <div class="card-image">
            ${
                item.imageUrl
                ? `<img src="${item.imageUrl}" class="food-image" alt="">`
                : `<div class="${item.imageClass} food-placeholder">${item.emoji}</div>`
            }
        </div>

        <div class="card-content">
            <h3 class="card-title">${item.name[currentLanguage]}</h3>
            <p class="card-description">${item.description[currentLanguage]}</p>
            <div class="card-footer">
                <span class="card-price">${item.price}</span>
                <span class="card-status ${item.available ? "status-available" : "status-unavailable"}">
    ${item.available ? statusText[currentLanguage].available : statusText[currentLanguage].unavailable}
</span>

            </div>
        </div>
    </div>
`).join("");

}

// ------------------ MODAL --------------------
function openModal(id) {
    const item = Object.values(menuData).flat().find(i => i.id === id);
    if (!item) return;

    document.getElementById("modalTitle").textContent = item.name[currentLanguage];
    document.getElementById("modalDescription").textContent = item.description[currentLanguage];
    document.getElementById("modalPrice").textContent = item.price;

    // ⭐ FIX ẢNH THẬT ⭐
    document.getElementById("modalImage").innerHTML =
        item.imageUrl
            ? `<img src="${item.imageUrl}" class="food-image" alt="">`
            : `<div class="${item.imageClass} food-placeholder">${item.emoji}</div>`;

    const statusEl = document.getElementById("modalStatus");
    statusEl.textContent = item.available
    ? statusText[currentLanguage].available
    : statusText[currentLanguage].unavailable;

statusEl.className = "modal-status " + 
    (item.available ? "status-available" : "status-unavailable");


    document.getElementById("modalOverlay").classList.add("active");
}

window.openModal = openModal;

document.getElementById("closeModal").onclick = () =>
    document.getElementById("modalOverlay").classList.remove("active");

// ------------------ LANGUAGE SWITCHER --------------------
document.querySelectorAll(".lang-item").forEach(btn => {
    btn.onclick = () => {

        // Active button
        document.querySelectorAll(".lang-item").forEach(i =>
            i.classList.remove("active")
        );
        btn.classList.add("active");

        // Change current language
        currentLanguage = btn.dataset.lang;

        // Update all UI text
        updateRestaurantText();   // Welcome + tagline + category title
        renderCategories();        // Category button name
        renderMenu();              // Menu items
    };
});

document.getElementById("openLangModal").onclick = () => {
    document.getElementById("langModal").classList.add("active");
};

document.getElementById("closeLangModal").onclick = () => {
    document.getElementById("langModal").classList.remove("active");
};

document.querySelectorAll(".lang-option").forEach(opt => {
    opt.onclick = () => {
        currentLanguage = opt.dataset.lang;

        updateRestaurantText();
        renderCategories();
        renderMenu();

        document.getElementById("langModal").classList.remove("active");
    };
});


// ------------------ INIT --------------------
async function init() {
    await loadRestaurantInfo();
    await loadCategories();
    await loadMenuData();
    initRealtime();       // ⭐ bật realtime sau khi load lần đầu
}

function initRealtime() {

    // 🟣 Realtime cho restaurant_info
    supabase.channel('rest-info-changes')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'restaurant_info'
        }, payload => {
            console.log("Restaurant info updated:", payload);
            loadRestaurantInfo();
        })
        .subscribe();


    // 🟡 Realtime cho categories
    supabase.channel('categories-changes')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'categories'
        }, payload => {
            console.log("Categories updated:", payload);
            loadCategories();
        })
        .subscribe();


    // 🟢 Realtime cho menu_items
    supabase.channel('menu-changes')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'menu_items'
        }, payload => {
            console.log("Menu updated:", payload);
            loadMenuData();   // reload menu
        })
        .subscribe();

}


init();
