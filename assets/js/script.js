let burgerBtn = document.getElementById("burgerBtn");
let popupMenu = document.getElementById("popupMenu");
let burgerimg

burgerBtn.addEventListener("click", function() {
    popupMenu.classList.toggle("open");
    document.body.classList.toggle("menu-open");
});
