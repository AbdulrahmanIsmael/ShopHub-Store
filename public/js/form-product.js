/* eslint-disable no-undef */
const fileInput = document.getElementById("product-image");
const fileNameDisplay = document.getElementById("file-upload-name");

fileInput.addEventListener("change", () => {
  if (fileInput.files && fileInput.files.length > 0) {
    fileNameDisplay.textContent = fileInput.files[0].name;
  } else {
    fileNameDisplay.textContent = "";
  }
});
