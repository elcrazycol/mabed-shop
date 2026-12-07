export type Lang = "ru" | "en";
export type Localized = Record<Lang, string>;

export interface MenuExtra {
  id: string;
  name: Localized;
  price: string;
}

export interface MenuItem {
  id: string;
  category: string;
  name: Localized;
  description: Localized;
  price: string;
  image: string;
  badge?: Localized;
  extras?: MenuExtra[];
}

export interface MenuCategory {
  id: string;
  name: Localized;
  note: Localized;
}

const photo = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

const burgerExtras: MenuExtra[] = [
  {
    id: "double-patty",
    name: { ru: "Вторая котлета", en: "Extra patty" },
    price: "3.00",
  },
  {
    id: "cheese",
    name: { ru: "Сыр чеддер", en: "Cheddar" },
    price: "1.00",
  },
  {
    id: "bacon",
    name: { ru: "Бекон", en: "Bacon" },
    price: "1.80",
  },
  {
    id: "jalapeno",
    name: { ru: "Халапеньо", en: "Jalapeño" },
    price: "0.80",
  },
];

export const CATEGORIES: MenuCategory[] = [
  {
    id: "burgers",
    name: { ru: "Бургеры", en: "Burgers" },
    note: { ru: "Смэш на чугунной плите", en: "Smashed on cast iron" },
  },
  {
    id: "pizza",
    name: { ru: "Пицца", en: "Pizza" },
    note: { ru: "Тесто холодного брожения", en: "Cold-fermented dough" },
  },
  {
    id: "hotdogs",
    name: { ru: "Хот-доги", en: "Hot dogs" },
    note: { ru: "Своя булочка, хрустящий лук", en: "House bun, crispy onion" },
  },
  {
    id: "sides",
    name: { ru: "Закуски", en: "Sides" },
    note: { ru: "К пиву, колу и просто так", en: "For sharing, or not" },
  },
  {
    id: "drinks",
    name: { ru: "Напитки", en: "Drinks" },
    note: { ru: "Холодные и не очень", en: "Cold and not so cold" },
  },
  {
    id: "combos",
    name: { ru: "Комбо", en: "Combos" },
    note: { ru: "Дешевле, чем по отдельности", en: "Cheaper than apart" },
  },
];

export const MENU: MenuItem[] = [
  {
    id: "double-smash",
    category: "burgers",
    name: { ru: "Двойной смэш", en: "Double Smash" },
    description: {
      ru: "Две котлеты, двойной чеддер, маринованные огурцы и соус на йогурте.",
      en: "Two patties, double cheddar, pickles and a yoghurt-based house sauce.",
    },
    price: "10.90",
    image: photo("photo-1553979459-d2229ba7433b"),
    badge: { ru: "Хит", en: "Hot" },
    extras: burgerExtras,
  },
  {
    id: "classic",
    category: "burgers",
    name: { ru: "Классик", en: "Classic" },
    description: {
      ru: "Говядина, салат айсберг, томат, лук и фирменный соус.",
      en: "Beef, iceberg, tomato, onion and the house sauce.",
    },
    price: "7.90",
    image: photo("photo-1568901346375-23c9450c58cd"),
    extras: burgerExtras,
  },
  {
    id: "chicken-crunch",
    category: "burgers",
    name: { ru: "Чикен Кранч", en: "Chicken Crunch" },
    description: {
      ru: "Хрустящее куриное филе, капустный салат и острый майонез.",
      en: "Crispy chicken fillet, slaw and spicy mayo.",
    },
    price: "8.50",
    image: photo("photo-1606755962773-d324e0a13086"),
    badge: { ru: "Новое", en: "New" },
    extras: burgerExtras,
  },
  {
    id: "pepperoni",
    category: "pizza",
    name: { ru: "Пепперони", en: "Pepperoni" },
    description: {
      ru: "Томатный соус, моцарелла и острая пепперони.",
      en: "Tomato sauce, mozzarella and spicy pepperoni.",
    },
    price: "11.50",
    image: photo("photo-1513104890138-7c749659a591"),
    extras: [
      {
        id: "large",
        name: { ru: "Большая, 35 см", en: "Large, 35 cm" },
        price: "4.00",
      },
      {
        id: "extra-cheese",
        name: { ru: "Двойной сыр", en: "Double cheese" },
        price: "1.50",
      },
    ],
  },
  {
    id: "margherita",
    category: "pizza",
    name: { ru: "Маргарита", en: "Margherita" },
    description: {
      ru: "Моцарелла, томаты, базилик и оливковое масло.",
      en: "Mozzarella, tomatoes, basil and olive oil.",
    },
    price: "9.50",
    image: photo("photo-1565299624946-b28f40a0ae38"),
    extras: [
      {
        id: "large",
        name: { ru: "Большая, 35 см", en: "Large, 35 cm" },
        price: "4.00",
      },
      {
        id: "extra-cheese",
        name: { ru: "Двойной сыр", en: "Double cheese" },
        price: "1.50",
      },
    ],
  },
  {
    id: "four-cheese",
    category: "pizza",
    name: { ru: "Четыре сыра", en: "Four Cheese" },
    description: {
      ru: "Моцарелла, горгонзола, пармезан и чеддер.",
      en: "Mozzarella, gorgonzola, parmesan and cheddar.",
    },
    price: "10.90",
    image: photo("photo-1594007654729-407eedc4be65"),
    extras: [
      {
        id: "large",
        name: { ru: "Большая, 35 см", en: "Large, 35 cm" },
        price: "4.00",
      },
      {
        id: "extra-cheese",
        name: { ru: "Двойной сыр", en: "Double cheese" },
        price: "1.50",
      },
    ],
  },
  {
    id: "bacon-hotdog",
    category: "hotdogs",
    name: { ru: "Хот-дог с беконом", en: "Bacon Hot Dog" },
    description: {
      ru: "Сосиска на гриле, бекон, жареный лук и горчица.",
      en: "Grilled sausage, bacon, fried onion and mustard.",
    },
    price: "6.50",
    image: photo("photo-1619740455993-9e612b1af08a"),
    extras: [
      {
        id: "cheese",
        name: { ru: "Сыр", en: "Cheese" },
        price: "1.00",
      },
      {
        id: "bacon",
        name: { ru: "Ещё бекон", en: "Extra bacon" },
        price: "1.80",
      },
    ],
  },
  {
    id: "hotdog-pair",
    category: "hotdogs",
    name: { ru: "Пара хот-догов", en: "Hot Dog Pair" },
    description: {
      ru: "Два хот-дога с горчицей, кетчупом и зелёным луком.",
      en: "Two hot dogs with mustard, ketchup and spring onion.",
    },
    price: "8.90",
    image: photo("photo-1612392061787-2d078b3e573c"),
    extras: [
      {
        id: "cheese",
        name: { ru: "Сыр", en: "Cheese" },
        price: "1.00",
      },
    ],
  },
  {
    id: "fries",
    category: "sides",
    name: { ru: "Картофель фри", en: "Fries" },
    description: {
      ru: "Тонкая соломка, морская соль.",
      en: "Shoestring cut, sea salt.",
    },
    price: "3.50",
    image: photo("photo-1573080496219-bb080dd4f877"),
    extras: [
      {
        id: "cheese-sauce",
        name: { ru: "Сырный соус", en: "Cheese sauce" },
        price: "1.20",
      },
    ],
  },
  {
    id: "wings",
    category: "sides",
    name: { ru: "Крылья", en: "Wings" },
    description: {
      ru: "Шесть штук, глазурь барбекю, кунжут.",
      en: "Six pieces, barbecue glaze, sesame.",
    },
    price: "5.90",
    image: photo("photo-1608039755401-742074f0548d"),
    extras: [
      {
        id: "sauce",
        name: { ru: "Соус на выбор", en: "Extra dip" },
        price: "0.60",
      },
    ],
  },
  {
    id: "onion-rings",
    category: "sides",
    name: { ru: "Луковые кольца", en: "Onion Rings" },
    description: {
      ru: "Хрустящая панировка и соус ранч.",
      en: "Crispy batter and ranch dip.",
    },
    price: "4.50",
    image: photo("photo-1639024471283-03518883512d"),
  },
  {
    id: "cola",
    category: "drinks",
    name: { ru: "Кола, 0,5", en: "Cola, 0.5" },
    description: {
      ru: "Ледяная, в стекле.",
      en: "Ice cold, glass bottle.",
    },
    price: "2.50",
    image: photo("photo-1554866585-cd94860890b7"),
    extras: [
      {
        id: "large",
        name: { ru: "Большая, 0,9", en: "Large, 0.9" },
        price: "1.00",
      },
    ],
  },
  {
    id: "lemonade",
    category: "drinks",
    name: { ru: "Лимонад", en: "Lemonade" },
    description: {
      ru: "Лимон, мята, немного меда.",
      en: "Lemon, mint, a little honey.",
    },
    price: "3.20",
    image: photo("photo-1523677011781-c91d1bbe2f9e"),
    extras: [
      {
        id: "large",
        name: { ru: "Большой, 0,7", en: "Large, 0.7" },
        price: "1.00",
      },
    ],
  },
  {
    id: "milkshake",
    category: "drinks",
    name: { ru: "Милкшейк", en: "Milkshake" },
    description: {
      ru: "Ваниль, клубника или шоколад.",
      en: "Vanilla, strawberry or chocolate.",
    },
    price: "4.50",
    image: photo("photo-1572490122747-3968b75cc699"),
  },
  {
    id: "coffee",
    category: "drinks",
    name: { ru: "Кофе", en: "Coffee" },
    description: {
      ru: "Эспрессо, американо или капучино.",
      en: "Espresso, americano or cappuccino.",
    },
    price: "2.90",
    image: photo("photo-1509042239860-f550ce710b93"),
  },
  {
    id: "solo-combo",
    category: "combos",
    name: { ru: "Соло-комбо", en: "Solo Combo" },
    description: {
      ru: "Классик, картошка фри и кола.",
      en: "Classic, fries and a cola.",
    },
    price: "14.90",
    image: photo("photo-1586816001966-79b736744398"),
  },
  {
    id: "combo-duo",
    category: "combos",
    name: { ru: "Комбо на двоих", en: "Duo Combo" },
    description: {
      ru: "Два классических бургера, большая картошка и две колы.",
      en: "Two classics, large fries and two colas.",
    },
    price: "24.90",
    image: photo("photo-1550547660-d9450f859349"),
    badge: { ru: "Выгодно", en: "Deal" },
  },
  {
    id: "family-combo",
    category: "combos",
    name: { ru: "Семейное комбо", en: "Family Combo" },
    description: {
      ru: "Две пиццы, крылья и четыре напитка.",
      en: "Two pizzas, wings and four drinks.",
    },
    price: "44.90",
    image: photo("photo-1571407970349-bc81e7e96d47"),
    badge: { ru: "Для компании", en: "For a crowd" },
  },
];

export function findItem(id: string): MenuItem | undefined {
  return MENU.find((item) => item.id === id);
}

export function findExtra(item: MenuItem, id: string): MenuExtra | undefined {
  return item.extras?.find((extra) => extra.id === id);
}

export function itemsOf(category: string): MenuItem[] {
  return MENU.filter((item) => item.category === category);
}

export const CLUB = {
  price: "39.00",
  periodSeconds: 30 * 24 * 60 * 60,
  memo: { ru: "Клуб FOOD COURTY", en: "FOOD COURTY Club" },
};
