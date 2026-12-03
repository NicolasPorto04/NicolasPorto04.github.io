"use strict";

// grab everything from the page
const display = document.getElementById("phone-display");
const field = document.getElementById("blast-field");
const keypad = field.querySelector(".keypad");
const wall = field.querySelector(".wall");
const blocks = field.querySelectorAll(".tnt");
const submitButton = document.getElementById("submit");
const deleteButton = document.getElementById("delete");

// the number typed so far, a phone number is 10 digits
const digits = [];
const MAX_DIGITS = 10;


// adding the digit

function updateDisplay() {
    let next = 0;
    display.value = "(___) ___-____".replace(/_/g, function () {
        if (next < digits.length) {
            next += 1;
            return digits[next - 1];
        }
        return "_";
    });

    const full = digits.length >= MAX_DIGITS;

    // submit only works once all 10 digits are in
    submitButton.disabled = !full;

    // delete only works when there is something to delete
    deleteButton.disabled = digits.length === 0;

    // lock the blocks when the number is full, unlock them after a delete
    keypad.classList.toggle("is-full", full);
    blocks.forEach(function (block) {
        block.disabled = full;
    });
}

function addDigit(block) {
    // number is full, nothing gets added
    if (digits.length >= MAX_DIGITS) {
        return false;
    }
    digits.push(block.dataset.digit);
    updateDisplay();
    return true;
}

function deleteDigit() {
    digits.pop();
    updateDisplay();
}


// the block falls

function fall(block) {
    // already down there, leave it alone
    if (block.classList.contains("is-fallen")) {
        return;
    }

    // where the block is now and where it lands, measured inside the play area
    const fieldBox = field.getBoundingClientRect();
    const blockBox = block.getBoundingClientRect();
    const wallBox = wall.getBoundingClientRect();

    const startLeft = blockBox.left - fieldBox.left - field.clientLeft;
    const startTop = blockBox.top - fieldBox.top - field.clientTop;
    const size = block.offsetWidth;
    const tilt = Math.random() * 16 - 8;

    // start by landing on the wall
    let landTop = wallBox.top - fieldBox.top - field.clientTop - size;

    // if a fallen block is underneath, land on top of it instead
    blocks.forEach(function (other) {
        if (other === block || !other.classList.contains("is-fallen")) {
            return;
        }

        const otherLeft = parseFloat(other.style.left);
        const otherTop = parseFloat(other.style.top);
        const sideBySide = Math.abs(otherLeft - startLeft) < size;

        if (sideBySide && otherTop - size < landTop) {
            landTop = otherTop - size;
        }
    });

    // pin it where it is first, is-fallen makes it absolute
    block.style.left = startLeft + "px";
    block.style.top = startTop + "px";
    block.classList.add("is-fallen", "is-lit");

    // makes the browser register the start spot so the drop animates
    void block.offsetWidth;

    // now let it drop
    block.style.top = landTop + "px";
    block.style.setProperty("--tilt", tilt + "deg");

    // fuse is 15 seconds
    setTimeout(function () {
        explode(block);
    }, 15000);
}


// tnt explodes

function explode(block) {
    block.classList.remove("is-lit");
    block.classList.add("is-exploding");

    // 400ms is the length of the flash animation in the css
    setTimeout(function () {
        block.classList.remove("is-exploding");
    }, 400);
}


// clicking a block adds the digit, then it falls
blocks.forEach(function (block) {
    block.addEventListener("click", function () {
        if (addDigit(block)) {
            fall(block);
        }
    });
});

// delete takes off the last digit
deleteButton.addEventListener("click", deleteDigit);

updateDisplay();