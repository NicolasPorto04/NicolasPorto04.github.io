"use strict";

// grab everything from the page
const display = document.getElementById("phone-display");
const field = document.getElementById("blast-field");
const keypad = field.querySelector(".keypad");
const wall = field.querySelector(".wall");
const blocks = field.querySelectorAll(".tnt");
const bricks = field.querySelectorAll(".brick");
const submitButton = document.getElementById("submit");
const deleteButton = document.getElementById("delete");
const resultBox = document.getElementById("result");
const resultText = document.getElementById("result-text");
const resultClose = document.getElementById("result-close");

// the number user has typed
const digits = [];
const MAX_DIGITS = 10;

// the one shared timer
const FUSE_SECONDS = 5;
let secondsLeft = 0;
let countdown = null;

// how many times the phone has blown up
let explosions = 0;

// blocks clicked this round, these are the ones that explode
let lit = [];

// blocks resting on the ground and where they sit
let resting = [];

// blocks flying around after a blast
let movers = [];
let lastFrame = 0;
let frameRunning = false;

// physics, in pixels and seconds
const GRAVITY = 1800;
const BOUNCE = 0.35;        // how much speed a block keeps when it bounces
const WALL_BOUNCE = 0.6;    // same, for the sides of the play area
const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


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

// 1 is "once", 2 is "twice", anything more is "3 times"
function timesText(count) {
    if (count === 1) {
        return "once";
    }
    if (count === 2) {
        return "twice";
    }
    return count + " times";
}

// helpers

function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
}

// where a block sits right now, measured inside the play area
function positionOf(block) {
    // once a block has moved, its spot is written on it
    if (block.style.top !== "") {
        return { left: parseFloat(block.style.left), top: parseFloat(block.style.top) };
    }

    // still in the keypad, measure it
    return { left: block.offsetLeft, top: block.offsetTop };
}

// a block still sitting in the keypad has never been moved
function inKeypad(block) {
    return block.style.top === "";
}

// the highest resting block under this spot, or null if there is none
function blockUnder(left, size) {
    let under = null;

    resting.forEach(function (spot) {
        const sideBySide = Math.abs(spot.left - left) < size;

        if (sideBySide && (under === null || spot.top < under.top)) {
            under = spot;
        }
    });

    return under;
}

// how high a block ends up: on top of the block under it, or on the wall
function groundTop(left, size) {
    const under = blockUnder(left, size);

    if (under !== null) {
        return under.top - size;
    }
    return wall.offsetTop - size;
}


// 1. click: the block falls and joins this round

function fall(block) {
    // still in the keypad, drop it onto the ground
    if (inKeypad(block)) {
        const start = positionOf(block);
        const size = block.offsetWidth;
        const landTop = groundTop(start.left, size);
        const tilt = randomBetween(-8, 8);

        // pin it where it is first so the drop animates
        block.style.left = start.left + "px";
        block.style.top = start.top + "px";
        block.classList.add("is-fallen");
        void block.offsetWidth;

        block.style.top = landTop + "px";
        block.style.setProperty("--tilt", tilt + "deg");
        resting.push({ block: block, left: start.left, top: landTop });
    }

    // already part of this round, nothing else to do
    if (block.classList.contains("is-lit")) {
        return;
    }

    block.classList.add("is-lit");
    lit.push(block);

    // first click of the round starts the one timer
    if (countdown === null) {
        startTimer();
    }
    showTime();
}


// 2. the one shared timer

function startTimer() {
    secondsLeft = FUSE_SECONDS;
    countdown = setInterval(tick, 1000);
}

function tick() {
    secondsLeft -= 1;

    if (secondsLeft <= 0) {
        stopTimer();
        explodeAll();
    } else {
        showTime();
    }
}

function stopTimer() {
    clearInterval(countdown);
    countdown = null;

    // clear the countdown off every block
    blocks.forEach(function (block) {
        const timer = block.querySelector(".fuse-timer");
        timer.textContent = "";
        timer.classList.remove("is-low");
    });
}

// every lit block shows the same countdown
function showTime() {
    lit.forEach(function (block) {
        const timer = block.querySelector(".fuse-timer");
        timer.textContent = secondsLeft;
        timer.classList.toggle("is-low", secondsLeft <= 3);
    });
}


// 3. boom: every block clicked this round explodes

function explodeAll() {
    const exploding = lit;
    lit = [];
    explosions += 1;

    exploding.forEach(function (block) {
        const spot = positionOf(block);
        const size = block.offsetWidth;

        block.classList.remove("is-lit");
        block.classList.add("is-exploding", "is-exploded");

        // 400ms is the length of the flash animation in the css
        setTimeout(function () {
            block.classList.remove("is-exploding");
        }, 400);

        // the blast hits the bricks right under and around it
        breakBricks(spot.left, spot.top, size, size * 0.5);
    });

        // the blast throws nearby resting blocks away from it
    exploding.forEach(function (block) {
        blastNearby(block, exploding);
    });

    // then the exploding blocks get thrown
    exploding.forEach(function (block) {
        launch(block, randomBetween(-500, 500), randomBetween(-1100, -700));
    });

    // anything left with nothing under it falls
    dropFloating();
}

// throws every resting block within reach of a blast, away from it
function blastNearby(block, exploding) {
    const spot = positionOf(block);
    const size = block.offsetWidth;
    const blastX = spot.left + size / 2;
    const blastY = spot.top + size / 2;
    const reach = size * 2.5;

    // copy, because launch takes blocks out of resting
    resting.slice().forEach(function (other) {
        if (exploding.includes(other.block)) {
            return;
        }

        const otherX = other.left + size / 2;
        const otherY = other.top + size / 2;

        if (Math.hypot(otherX - blastX, otherY - blastY) < reach) {
            const away = otherX < blastX ? -1 : 1;
            launch(other.block, away * randomBetween(300, 600), randomBetween(-900, -600));
        }
    });
}

// a resting block whose support got thrown away falls down
function dropFloating() {
    resting.slice().forEach(function (spot) {
        const size = spot.block.offsetWidth;
        let ground = wall.offsetTop - size;

        resting.forEach(function (other) {
            const below = other.top > spot.top;
            const sideBySide = Math.abs(other.left - spot.left) < size;

            if (other !== spot && below && sideBySide && other.top - size < ground) {
                ground = other.top - size;
            }
        });

        if (spot.top < ground - 1) {
            launch(spot.block, 0, 0);
        }
    });
}

// hits every brick within reach of the bottom middle of a block
function breakBricks(left, top, size, reach) {
    const blastX = left + size / 2;
    const blastY = top + size;

    bricks.forEach(function (brick) {
        const brickX = brick.offsetLeft + brick.offsetWidth / 2;
        const brickY = brick.offsetTop + brick.offsetHeight / 2;

        if (Math.hypot(brickX - blastX, brickY - blastY) < reach) {
            hitBrick(brick);
        }
    });
}

// a brick that gets hit breaks
function hitBrick(brick) {
    brick.classList.add("is-gone");
}

// 4. flying blocks

// sends a block flying with a speed to the side (vx) and up or down (vy)
function launch(block, vx, vy) {
    const start = positionOf(block);

    // pin it where it is, is-moving turns off the css transition so js can move it
    block.style.left = start.left + "px";
    block.style.top = start.top + "px";
    block.classList.add("is-fallen", "is-moving");

    // it is not resting anymore
    resting = resting.filter(function (spot) {
        return spot.block !== block;
    });

    movers.push({
        block: block,
        x: start.left,
        y: start.top,
        vx: vx,
        vy: vy,
        tilt: 0,
        spin: randomBetween(-400, 400),
        bounced: false,
        slides: 0
    });

    startFrames();
}

// a flying block that touches a block still in the keypad knocks it loose
function knockLoose(mover, size) {
    blocks.forEach(function (other) {
        if (other === mover.block || !inKeypad(other)) {
            return;
        }

        const touching = Math.abs(other.offsetLeft - mover.x) < size &&
            Math.abs(other.offsetTop - mover.y) < size;

        if (touching) {
            launch(other, mover.vx * 0.8 + randomBetween(-150, 150), randomBetween(-700, -400));
        }
    });
}

// one small step of the flight for every flying block
function moveStep(dt) {
    // copy, because blocks can be added or removed during the step
    movers.slice().forEach(function (mover) {
        const size = mover.block.offsetWidth;
        const maxLeft = field.clientWidth - size;

        // gravity pulls it down, speed moves it
        mover.vy += GRAVITY * dt;
        mover.x += mover.vx * dt;
        mover.y += mover.vy * dt;
        mover.tilt += mover.spin * dt;

        // bounce off the sides and the top of the play area
        if (mover.x < 0) {
            mover.x = 0;
            mover.vx = -mover.vx * WALL_BOUNCE;
        }
        if (mover.x > maxLeft) {
            mover.x = maxLeft;
            mover.vx = -mover.vx * WALL_BOUNCE;
        }
        if (mover.y < 0) {
            mover.y = 0;
            mover.vy = -mover.vy * WALL_BOUNCE;
        }

        knockLoose(mover, size);

        // hits the ground or a resting block
        const ground = groundTop(mover.x, size);

        if (mover.y >= ground && mover.vy > 0) {
            mover.y = ground;
            const under = blockUnder(mover.x, size);
            const offCenter = under !== null && Math.abs(mover.x - under.left) > size * 0.3;

            if (offCenter && mover.slides < 60) {
                // landed half off another block: it tips and slides off the side
                mover.slides += 1;
                mover.vy = 0;
                mover.vx = mover.x > under.left ? 300 : -300;
            } else if (!mover.bounced) {
                // first hit: if it landed on the wall, it breaks the brick under it
                if (ground === wall.offsetTop - size) {
                    breakBricks(mover.x, mover.y, size, size * 0.2);
                }

                // bounces once
                mover.bounced = true;
                mover.vy = -mover.vy * BOUNCE;
                mover.vx = mover.vx * 0.6;
            } else {
                settle(mover);
            }
        }

        mover.block.style.left = mover.x + "px";
        mover.block.style.top = mover.y + "px";
        mover.block.style.setProperty("--tilt", mover.tilt + "deg");
    });
}

// a block that has bounced and landed again stops and rests at the angle it landed
function settle(mover) {
    mover.block.classList.remove("is-moving");

    resting.push({ block: mover.block, left: mover.x, top: mover.y });
    movers = movers.filter(function (other) {
        return other !== mover;
    });
}

// runs the flight frame by frame until every block has settled
function startFrames() {
    if (frameRunning) {
        return;
    }

    // reduced motion: skip the flight and drop everything where it lands
    if (calmMotion) {
        let steps = 0;
        while (movers.length > 0 && steps < 3000) {
            moveStep(1 / 60);
            steps += 1;
        }
        return;
    }

    frameRunning = true;
    lastFrame = performance.now();
    requestAnimationFrame(frame);
}

function frame(now) {
    // seconds since the last frame, capped so a slow frame does not teleport blocks
    const dt = Math.min((now - lastFrame) / 1000, 0.03);
    lastFrame = now;

    moveStep(dt);

    if (movers.length > 0) {
        requestAnimationFrame(frame);
    } else {
        frameRunning = false;
    }
}


// clicking a block adds the digit, then it falls and joins the round
blocks.forEach(function (block) {
    block.addEventListener("click", function () {
        if (addDigit(block)) {
            fall(block);
        }
    });
});

// delete takes off the last digit
deleteButton.addEventListener("click", deleteDigit);

// submit stops the timer and shows the finished number
submitButton.addEventListener("click", function () {
    stopTimer();

    lit.forEach(function (block) {
        block.classList.remove("is-lit");
    });
    lit = [];

    // reward if nothing blew up, otherwise count the blasts
    const won = explosions === 0;

    resultBox.classList.add("is-shown");
    resultBox.classList.toggle("is-win", won);
    resultBox.classList.toggle("is-fail", !won);

    if (won) {
        resultText.textContent = "Dialing " + display.value + ". Congrats on not blowing up!";
    } else {
        resultText.textContent = "Your phone blew up " + timesText(explosions) + ".";
    }

    // move focus to Close so keyboard users land on the message
    resultClose.focus();
});

// close hides the message and puts focus back on Submit
resultClose.addEventListener("click", function () {
    resultBox.classList.remove("is-shown");
    submitButton.focus();
});


// when the window changes size, put the resting blocks back on the ground
window.addEventListener("resize", function () {
    const old = resting;
    resting = [];

    // land them again in the same order, kept inside the play area
    old.forEach(function (spot) {
        const size = spot.block.offsetWidth;
        const left = Math.min(spot.left, field.clientWidth - size);
        const top = groundTop(left, size);

        resting.push({ block: spot.block, left: left, top: top });
        spot.block.style.left = left + "px";
        spot.block.style.top = top + "px";
    });
});

updateDisplay();