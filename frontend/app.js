// Select elements from the DOM
const heading = document.getElementById('heading');
const button = document.getElementById('actionBtn');

// Add a click event listener to the button
button.addEventListener('click', () => {
    heading.textContent = 'You Clicked the Button!';
    heading.style.color = '#28a745';
});