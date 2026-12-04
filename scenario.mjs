const button = (text, callback_data) => ({ text, callback_data });
const rows = (...options) => options.map(([text, action]) => [button(text, action)]);
const home = ['Главное меню', 'start'];
const member = ['Личный кабинет', 'member'];
const buttonBack = ['Мой абонемент', 'pass'];
const trainers = {
    yoga: { name: 'Йога', detail: 'Групповые занятия на гибкость, силу и внимание к дыханию. Подходят для первого знакомства с йогой.' },
    gym: { name: 'Тренажёрный зал', detail: 'Тренер помогает подобрать нагрузку, разобраться в технике упражнений и составить индивидуальный план.' },
    boxing: { name: 'Бокс', detail: 'На занятиях разбирают стойку, технику ударов и тактику. Нагрузку подбирают по уровню подготовки.' },
    crossfit: { name: 'Кроссфит', detail: 'Функциональные тренировки на силу и выносливость. Сложность упражнений можно менять под уровень участника.' },
};
const classes = {
    yoga: { name: 'Йога', time: 'Сегодня · 18:30', duration: '55 минут', level: 'Любой уровень' },
    boxing: { name: 'Основы бокса', time: 'Сегодня · 19:30', duration: '60 минут', level: 'Начальный уровень' },
    crossfit: { name: 'Кроссфит', time: 'Завтра · 18:00', duration: '50 минут', level: 'Любой уровень' },
};
const trials = { early: 'Пробное занятие · 17:00', late: 'Пробное занятие · 19:00' };
const classLabel = slot => `${slot.name} · ${slot.time}`;
const entry = {
    text: 'Добро пожаловать! Выберите, как хотите познакомиться с сервисом фитнес-клуба.',
    keyboard: rows(['У меня есть абонемент', 'member'], ['Хочу познакомиться с клубом', 'guest']),
};

function contact(role) {
    return {
        text: 'По нестандартному вопросу бот предусмотрел переход к администратору клуба.',
        keyboard: rows(['Чат с менеджером', 'staff'], role === 'guest' ? ['Меню нового клиента', 'guest'] : member),
    };
}

export function createDemo() {
    const sessions = new Map();
    return function next(chatId, action) {
        const now = Date.now();
        for (const [id, session] of sessions) {
            if (session.expires < now) sessions.delete(id);
        }
        if (action === 'start') {
            sessions.delete(chatId);
            return entry;
        }

        const session = sessions.get(chatId) ?? { role: null, request: null, freeze: null, draft: null, bookings: new Set() };
        session.expires = now + 30 * 60 * 1000;
        sessions.set(chatId, session);

        const receipt = (request, source) => {
            session.request = request;
            return {
                text: `${request.type}\n${request.detail}\n\nГотово в демо. Это пример операции в личном кабинете.`,
                keyboard: rows(['Как выглядела бы запись в FitBase', 'crm'], source),
            };
        };
        const menu = {
            member: () => {
                session.role = 'member';
                return {
                    text: 'Добро пожаловать в личный кабинет! Здесь можно записаться на тренировку, управлять абонементом или обратиться в клуб.',
                    keyboard: rows(['Расписание тренировок', 'schedule'], ['Мои записи', 'bookings'], buttonBack, ['Тренеры', 'trainers'], ['Контакты и обратная связь', 'contact'], home),
                };
            },
            guest: () => {
                session.role = 'guest';
                return {
                    text: 'Знакомство с клубом. Посмотрите, какие бывают занятия, или выберите пробное.',
                    keyboard: rows(['Записаться на пробное', 'trial'], ['Расписание тренировок', 'schedule'], ['Тренеры', 'trainers'], ['О клубе', 'about'], ['Контакты и обратная связь', 'contact'], home),
                };
            },
            about: () => ({
                text: 'Пример карточки клуба: групповые и индивидуальные тренировки, пробное занятие для новых клиентов.',
                keyboard: rows(['Записаться на пробное', 'trial'], ['Меню нового клиента', 'guest']),
            }),
            trial: () => ({
                text: 'Выберите время пробного занятия в демонстрационном расписании.',
                keyboard: rows(...Object.entries(trials).map(([id, label]) => [label, `trial:${id}`]), ['Меню нового клиента', 'guest']),
            }),
            pass: () => ({
                text: `Мой абонемент\nДействующий абонемент. Заморозку можно оформить из этого раздела.${session.freeze ? `\nЗапрошенная заморозка · ${session.freeze} дн.` : ''}`,
                keyboard: rows(['Заморозить абонемент', 'freeze'], ['Продлить абонемент', 'renew'], member),
            }),
            schedule: () => ({
                text: 'Откройте карточку занятия, чтобы узнать время, продолжительность и направление.',
                keyboard: rows(...Object.entries(classes).map(([id, slot]) => [classLabel(slot), `class:${id}`]),
                    session.role === 'guest' ? ['Меню нового клиента', 'guest'] : ['Мои записи', 'bookings']),
            }),
            trainers: () => ({
                text: 'Посмотрите, какие направления ведут тренеры и кому подходит каждое занятие.',
                keyboard: rows(...Object.entries(trainers).map(([id, trainer]) => [trainer.name, `trainer:${id}`]),
                    session.role === 'guest' ? ['Меню нового клиента', 'guest'] : member),
            }),
            bookings: () => ({
                text: session.bookings.size
                    ? Array.from(session.bookings, id => classLabel(classes[id])).join('\n')
                    : 'В этом сеансе пока нет записей.',
                keyboard: rows(['Расписание тренировок', 'schedule'], member),
            }),
            freeze: () => {
                session.draft = null;
                if (session.freeze) return {
                    text: 'Заморозка уже запрошена. По правилам она доступна один раз за абонемент. По другим срокам можно обратиться к сотруднику.',
                    keyboard: rows(['Контакты и обратная связь', 'contact'], buttonBack),
                };
                return {
                    text: 'Заморозка доступна на срок от 7 до 30 дней, один раз за срок абонемента. Выберите длительность.',
                    keyboard: rows(['7 дней', 'days:7'], ['14 дней', 'days:14'], ['30 дней', 'days:30'], buttonBack),
                };
            },
            confirmFreeze: () => {
                if (session.freeze || !session.draft) return menu.freeze();
                session.freeze = session.draft;
                session.draft = null;
                return receipt({ type: 'Запрос на заморозку', detail: `Длительность: ${session.freeze} дн.`, id: 'MEMBER-DEMO' }, buttonBack);
            },
            renew: () => ({
                text: 'Вы можете запросить продление абонемента. Оплаты в демо нет.',
                keyboard: rows(['Подтвердить запрос', 'confirmRenew'], buttonBack),
            }),
            confirmRenew: () => receipt({ type: 'Запрос на продление', detail: 'Действующий абонемент', id: 'MEMBER-DEMO' }, buttonBack),
            contact: () => contact(session.role),
            staff: () => ({
                text: 'В рабочем сценарии к диалогу подключился бы сотрудник. В этой демонстрации чат с сотрудником не открывается.',
                keyboard: rows(['Назад к контактам', 'contact'], home),
            }),
            crm: () => {
                if (!session.request) return entry;
                const { type, detail, id } = session.request;
                return {
                    text: `Пример записи в FitBase\nКарточка: ${id}\nОперация: ${type}\n${detail}\nИсточник: Telegram\n\nДанные в CRM не отправлены.`,
                    keyboard: rows(session.role === 'guest' ? ['Меню нового клиента', 'guest'] : member, home),
                };
            },
        };
        const commonActions = new Set(['member', 'guest', 'contact', 'staff', 'crm', 'trainers', 'schedule']);
        const guestActions = new Set(['about', 'trial']);
        const memberActions = new Set(['pass', 'bookings', 'freeze', 'confirmFreeze', 'renew', 'confirmRenew']);
        if (commonActions.has(action) || (session.role === 'guest' && guestActions.has(action)) ||
            (session.role === 'member' && memberActions.has(action))) return menu[action]();

        if (session.role === 'member' && !session.freeze && /^days:(7|14|30)$/.test(action)) {
            session.draft = Number(action.split(':')[1]);
            return {
                text: `Заморозить абонемент на ${session.draft} дн.?`,
                keyboard: rows(['Подтвердить заморозку', 'confirmFreeze'], ['Изменить срок', 'freeze']),
            };
        }
        const [kind, id] = action.split(':');
        if (session.role === 'guest' && kind === 'trial' && Object.hasOwn(trials, id)) {
            return receipt({ type: 'Запрос на пробное занятие', detail: trials[id], id: 'TRIAL-DEMO' }, ['Меню нового клиента', 'guest']);
        }
        if (kind === 'trainer' && Object.hasOwn(trainers, id)) {
            const trainer = trainers[id];
            const slot = classes[id];
            return {
                title: trainer.name,
                text: trainer.detail,
                keyboard: rows(...(slot ? [['Ближайшее занятие', `class:${id}`]] : []), ['Все тренеры', 'trainers']),
            };
        }
        if (kind === 'class' && Object.hasOwn(classes, id)) {
            const slot = classes[id];
            const book = session.role === 'guest'
                ? ['Выбрать пробное занятие', 'trial']
                : session.bookings.has(id) ? ['Мои записи', 'bookings'] : ['Подтвердить запись', `book:${id}`];
            return {
                title: slot.name,
                text: `${slot.time}\n${slot.duration} · ${slot.level}`,
                keyboard: rows(book, ['О тренере', `trainer:${id}`], ['К расписанию', 'schedule']),
            };
        }
        if (session.role === 'member' && kind === 'book' && Object.hasOwn(classes, id)) {
            if (session.bookings.has(id)) return menu.bookings();
            session.bookings.add(id);
            return receipt({ type: 'Запись на тренировку', detail: classLabel(classes[id]), id: 'MEMBER-DEMO' }, ['Мои записи', 'bookings']);
        }
        return { text: 'Откройте актуальное меню кнопкой ниже.', keyboard: rows(home) };
    };
}

