import { createDemo } from './scenario.mjs';

const screens = {
    start: ['Выберите сценарий', 'Фитнес-клуб в Telegram'],
    member: ['Действующий клиент', 'Личный кабинет'],
    guest: ['Новый клиент', 'Знакомство с клубом'],
    about: ['Новый клиент', 'О клубе'],
    trial: ['Новый клиент', 'Пробное занятие'],
    pass: ['Личный кабинет', 'Мой абонемент'],
    freeze: ['Мой абонемент', 'Заморозка'],
    days: ['Заморозка абонемента', 'Проверьте срок'],
    confirmFreeze: ['Мой абонемент', 'Запрос на заморозку'],
    schedule: ['Личный кабинет', 'Расписание'],
    class: ['Расписание', 'Тренировка'],
    book: ['Расписание', 'Запись на тренировку'],
    bookings: ['Личный кабинет', 'Мои записи'],
    trainers: ['Команда клуба', 'Тренеры'],
    trainer: ['Тренеры', 'Направление'],
    renew: ['Мой абонемент', 'Продление'],
    confirmRenew: ['Мой абонемент', 'Запрос на продление'],
    contact: ['Поддержка', 'Контакты и обратная связь'],
    staff: ['Поддержка', 'Чат с менеджером'],
    crm: ['Пример интеграции', 'Запись в FitBase'],
};
const fallbacks = {
    days: 'freeze', confirmFreeze: 'pass', confirmRenew: 'pass',
    class: 'schedule', book: 'bookings', bookings: 'member', trainer: 'trainers', staff: 'contact',
};
const demo = createDemo();
const telegram = window.Telegram?.WebApp;
const panel = document.querySelector('.app-panel');
const context = document.querySelector('.app-context');
const heading = document.querySelector('.app-title');
const copy = document.querySelector('.app-copy');
const actions = document.querySelector('.app-actions');
const membershipCard = document.querySelector('.membership-card');
let current = 'start';
let backTarget = 'start';

function typography(text) {
    return text.replace(/(?<![\p{L}\p{N}\p{M}-])(а|в|и|к|о|с|у|я|без|во|для|до|за|из|или|ко|на|над|не|ни|но|об|от|по|под|при|про|со)[ \t]+(?=[«“"(\p{L}\p{N}])/giu, '$1\u00a0');
}

function show(action, moveFocus = true) {
    const key = action.split(':')[0];
    const [label, defaultTitle] = screens[key] ?? screens.start;
    const view = demo('current-visitor', action);
    const title = view.title ?? defaultTitle;
    backTarget = fallbacks[key] ?? (current === 'start' || key === 'start' ? 'start' : current);
    current = key;
    panel.dataset.page = key;
    membershipCard.hidden = !['member', 'pass'].includes(key);
    context.textContent = typography(label);
    heading.textContent = typography(title);
    const lines = view.text.split('\n');
    const copyText = lines[0].toLowerCase() === title.toLowerCase() ? lines.slice(1).join('\n') : view.text;
    copy.textContent = typography(copyText.trim());
    actions.replaceChildren(...view.keyboard.flat().map(({ text, callback_data }, index) => {
        const element = document.createElement('button');
        element.type = 'button';
        element.className = index === 0 ? 'm-btn-2' : 'm-btn';
        element.dataset.action = callback_data;
        element.textContent = typography(text);
        element.addEventListener('click', () => show(callback_data));
        return element;
    }));
    if (key === 'start') telegram?.BackButton?.hide();
    else telegram?.BackButton?.show();
    if (moveFocus) {
        window.scrollTo(0, 0);
        heading.focus({ preventScroll: true });
    }
}

document.querySelector('.app-brand').addEventListener('click', () => show('start'));
telegram?.BackButton?.onClick(() => show(backTarget));
telegram?.ready();
telegram?.setHeaderColor?.('#ece9e4');
telegram?.setBackgroundColor?.('#ece9e4');
telegram?.expand?.();
show('start', false);
