let capturedElements = []
let elementsTriggerTime = {}
let elementsDelay = {}

function changeElementState(element, touch) {
    const uptime = performance.now();

    if (touch) {
        if (!element.classList.contains('dock-item-hover')) {
            element.classList.add('dock-item-hover');
            elementsTriggerTime[element.id] = uptime;
        }
    } else if (elementsTriggerTime[element.id] && uptime - elementsTriggerTime[element.id] > 1000) {
        element.classList.remove('dock-item-hover');
        delete elementsTriggerTime[element.id];
        delete elementsDelay[element.id];
    } else if (elementsTriggerTime[element.id]) {
        elementsDelay[element.id] = true;
    }
}

function sendTouchEvent(element) {
    element.dispatchEvent(new CustomEvent('custom_click'));
}

function checkTouchs(event, allowCapture = true) {
    // На новом касании (touchstart / pointerdown) начинаем захват заново.
    // На движении (allowCapture = false) НЕ очищаем массив — только корректируем.
    if (allowCapture) {
        capturedElements = [];
    }

    document.querySelectorAll('.dock-item').forEach(element => {
        const touch = isTouch(event, element);

        if (touch) {
            if (allowCapture && !capturedElements.includes(element)) {
                capturedElements.push(element);
            }
        } else if (!allowCapture) {
            // Палец/курсор ушёл с элемента — снимаем захват
            const index = capturedElements.indexOf(element);
            if (index !== -1) {
                capturedElements.splice(index, 1);
            }
        }

        changeElementState(element, touch);
    });
}

function releaseCaptured() {
    for (let i = 0; i < capturedElements.length; i++) {
        sendTouchEvent(capturedElements[i]);
    }
}

/* ---------- Touch ---------- */

document.addEventListener('touchstart', (event) => {
    checkTouchs(event);
});

document.addEventListener('touchmove', (event) => {
    checkTouchs(event, false);
});

document.addEventListener('touchend', (event) => {
    releaseCaptured();
    capturedElements = [];
    // Обновляем состояние кнопок после отпускания
    document.querySelectorAll('.dock-item').forEach(element => {
        changeElementState(element, false);
    });
});

/* ---------- Mouse (pointer) ---------- */

document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') {
        checkTouchs(event);
    }
});

document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') {
        checkTouchs(event, false);
    }
});

document.querySelectorAll('.dock-item').forEach(element => {
    element.addEventListener('click', (event) => {
        // click — это MouseEvent; pointerType у него может отсутствовать.
        // Считаем «не касанием» всё, что не touch.
        if (event.pointerType !== 'touch') {
            sendTouchEvent(element);
            checkTouchs(event);
        }
    });
});

/* ---------- Таймеры снятия hover ---------- */

setInterval(() => {
    const uptime = performance.now();

    Object.keys(elementsDelay).forEach(elementId => {
        if (uptime - elementsTriggerTime[elementId] > 150) {
            const element = document.getElementById(elementId);
            if (element) {
                element.classList.remove('dock-item-hover');
            }
            delete elementsTriggerTime[elementId];
            delete elementsDelay[elementId];
        }
    });
}, 50);