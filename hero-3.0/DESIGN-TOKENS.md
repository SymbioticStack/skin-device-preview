# Hero 3.0 — точные значения стекла и кнопок

Подбор в середине профессиональных диапазонов (frosted glass / iOS-like: blur 12–20px, saturate 140–180%, тёмно-зелёный фон 0.60–0.72).

## Шапка (стекло, desktop и mobile)

- `background: rgba(8, 22, 18, 0.66)`
- `backdrop-filter: blur(16px) saturate(160%)`
- `-webkit-backdrop-filter: blur(16px) saturate(160%)`
- `border-bottom: 1px solid rgba(255, 255, 255, 0.12)`
- Fallback без backdrop-filter: `background: rgba(8, 22, 18, 0.94)`
- Логотип: `filter: brightness(0) invert(1)` (исходный знак тёмный)
- Ссылки меню: `#f4f7f6`

## Плашка текста Hero (тёмно-зелёное стекло поверх Velaris)

- `background: rgba(8, 20, 18, 0.56)`
- `backdrop-filter: blur(14px) saturate(150%)`
- `-webkit-backdrop-filter: blur(14px) saturate(150%)`
- Fallback: `background: rgba(8, 20, 18, 0.82)`
- Текст: `#ffffff` / `rgba(255,255,255,.92)` — запас контраста AA на типичных кадрах градиента

## Правая панель промо-баннера каталога

Те же значения, что у плашки Hero (`rgba(8, 20, 18, 0.56)` + blur 14px / saturate 150%), белый текст.

## Нижние элементы управления витрины (не должны резать фото)

~90% прозрачность фона (opacity 0.10) + размытие, чтобы полоска оставалась читаемой:

- `background: rgba(8, 20, 18, 0.10)`
- `backdrop-filter: blur(12px) saturate(150%)`
- `-webkit-backdrop-filter: blur(12px) saturate(150%)`
- `border: 1px solid rgba(255, 255, 255, 0.28)`
- `color: #fff`
- Fallback: `background: rgba(8, 20, 18, 0.28)`

## Единая система кнопок `.b`

- `min-height: 44px`
- `padding: 0 20px`
- `border-radius: 10px`
- `border: 1px solid`
- `font-size: 15px`
- `font-weight: 650`
- `letter-spacing: 0.02em`
- `line-height: 1`
- Тёмные поверхности (шапка, hero, баннер):
  - `color: #fff`
  - `background: rgba(255, 255, 255, 0.06)`
  - `border-color: rgba(255, 255, 255, 0.55)`
  - hover: `background: rgba(255, 255, 255, 0.16)`, `border-color: rgba(255, 255, 255, 0.88)`
  - active: `background: rgba(255, 255, 255, 0.22)`
- Светлые поверхности (каталог, направления, диалог):
  - `color: #12544f`
  - `background: rgba(18, 84, 79, 0.04)`
  - `border-color: rgba(18, 84, 79, 0.45)`
  - hover: `background: rgba(18, 84, 79, 0.12)`, `border-color: #12544f`
- `:focus-visible`: `outline: 2px solid #7ec8b8; outline-offset: 3px`
