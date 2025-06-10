import type { Restaurant, Order, MenuItem } from '@/types';

export const mockMenuItems: Record<string, MenuItem[]> = {
  'restaurant-1': [
    { id: 'm1-1', restaurantId: 'restaurant-1', name: 'Margherita Pizza', description: 'Classic cheese and tomato pizza.', price: 12.99, imageUrl: 'https://placehold.co/300x200.png', category: 'Pizza', 'data-ai-hint': 'pizza cheese' },
    { id: 'm1-2', restaurantId: 'restaurant-1', name: 'Pepperoni Pizza', description: 'Pizza with pepperoni topping.', price: 14.99, imageUrl: 'https://placehold.co/300x200.png', category: 'Pizza', 'data-ai-hint': 'pizza pepperoni' },
    { id: 'm1-3', restaurantId: 'restaurant-1', name: 'Pasta Carbonara', description: 'Creamy pasta with bacon.', price: 13.50, imageUrl: 'https://placehold.co/300x200.png', category: 'Pasta', 'data-ai-hint': 'pasta carbonara' },
    { id: 'm1-4', restaurantId: 'restaurant-1', name: 'Tiramisu', description: 'Classic Italian dessert.', price: 6.00, imageUrl: 'https://placehold.co/300x200.png', category: 'Desserts', 'data-ai-hint': 'tiramisu dessert' },
  ],
  'restaurant-2': [
    { id: 'm2-1', restaurantId: 'restaurant-2', name: 'Sushi Platter', description: 'Assorted sushi and sashimi.', price: 25.00, imageUrl: 'https://placehold.co/300x200.png', category: 'Sushi', 'data-ai-hint': 'sushi platter' },
    { id: 'm2-2', restaurantId: 'restaurant-2', name: 'Ramen Noodles', description: 'Rich pork broth ramen.', price: 15.00, imageUrl: 'https://placehold.co/300x200.png', category: 'Noodles', 'data-ai-hint': 'ramen noodles' },
    { id: 'm2-3', restaurantId: 'restaurant-2', name: 'Mochi Ice Cream', description: 'Japanese rice cake with ice cream filling.', price: 7.50, imageUrl: 'https://placehold.co/300x200.png', category: 'Desserts', 'data-ai-hint': 'mochi icecream' },
  ],
  'restaurant-3': [
    { id: 'm3-1', restaurantId: 'restaurant-3', name: 'Chicken Tacos', description: 'Set of 3 chicken tacos.', price: 10.99, imageUrl: 'https://placehold.co/300x200.png', category: 'Main', 'data-ai-hint': 'chicken tacos' },
    { id: 'm3-2', restaurantId: 'restaurant-3', name: 'Guacamole & Chips', description: 'Freshly made guacamole with tortilla chips.', price: 8.00, imageUrl: 'https://placehold.co/300x200.png', category: 'Appetizers', 'data-ai-hint': 'guacamole chips' },
    { id: 'm3-3', restaurantId: 'restaurant-3', name: 'Churros', description: 'Cinnamon sugar churros with chocolate sauce.', price: 6.50, imageUrl: 'https://placehold.co/300x200.png', category: 'Desserts', 'data-ai-hint': 'churros dessert' },
  ],
   'restaurant-4': [
    { id: 'm4-1', restaurantId: 'restaurant-4', name: 'Vegan Burger', description: 'Plant-based patty with all the fixings.', price: 13.50, imageUrl: 'https://placehold.co/300x200.png', category: 'Burgers', 'data-ai-hint': 'vegan burger' },
    { id: 'm4-2', restaurantId: 'restaurant-4', name: 'Quinoa Salad', description: 'Healthy quinoa salad with fresh vegetables.', price: 11.00, imageUrl: 'https://placehold.co/300x200.png', category: 'Salads', 'data-ai-hint': 'quinoa salad' },
    { id: 'm4-3', restaurantId: 'restaurant-4', name: 'Smoothie Bowl', description: 'Acai smoothie bowl with fruits and granola.', price: 9.50, imageUrl: 'https://placehold.co/300x200.png', category: 'Breakfast', 'data-ai-hint': 'smoothie bowl' },
  ],
};

export const mockRestaurants: Restaurant[] = [
  { id: 'restaurant-1', name: 'Luigi\'s Pizzeria', cuisine: 'Italian', rating: 4.5, deliveryTime: '25-35 min', imageUrl: 'https://placehold.co/400x250.png', menu: mockMenuItems['restaurant-1'], address: '123 Pizza St, Foodville', 'data-ai-hint': 'italian pizza' },
  { id: 'restaurant-2', name: 'Sakura Sushi', cuisine: 'Japanese', rating: 4.8, deliveryTime: '30-40 min', imageUrl: 'https://placehold.co/400x250.png', menu: mockMenuItems['restaurant-2'], address: '456 Sushi Ave, Chopstick City', 'data-ai-hint': 'japanese sushi' },
  { id: 'restaurant-3', name: 'El Sombrero Taqueria', cuisine: 'Mexican', rating: 4.3, deliveryTime: '20-30 min', imageUrl: 'https://placehold.co/400x250.png', menu: mockMenuItems['restaurant-3'], address: '789 Taco Rd, Flavor Town', 'data-ai-hint': 'mexican tacos' },
  { id: 'restaurant-4', name: 'Green Leaf Cafe', cuisine: 'Vegan', rating: 4.7, deliveryTime: '35-45 min', imageUrl: 'https://placehold.co/400x250.png', menu: mockMenuItems['restaurant-4'], address: '101 Veggie Ln, Healthburg', 'data-ai-hint': 'vegan healthy' },
];

export const mockOrders: Order[] = [
  {
    id: 'order-1',
    userId: 'user-123', // Example user ID
    restaurantId: 'restaurant-1',
    restaurantName: 'Luigi\'s Pizzeria',
    items: [
      { menuItemId: 'm1-1', name: 'Margherita Pizza', quantity: 1, price: 12.99 },
      { menuItemId: 'm1-4', name: 'Tiramisu', quantity: 2, price: 6.00 },
    ],
    totalAmount: 24.99,
    status: 'delivered',
    orderDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    deliveryAddress: '123 Main St, Anytown, USA',
    estimatedDeliveryTime: '6:15 PM - 6:30 PM',
  },
  {
    id: 'order-2',
    userId: 'user-123',
    restaurantId: 'restaurant-2',
    restaurantName: 'Sakura Sushi',
    items: [
      { menuItemId: 'm2-1', name: 'Sushi Platter', quantity: 1, price: 25.00 },
    ],
    totalAmount: 25.00,
    status: 'preparing',
    orderDate: new Date(),
    deliveryAddress: '123 Main St, Anytown, USA',
    estimatedDeliveryTime: '7:00 PM - 7:15 PM',
  },
];

// Helper functions to get mock data
export const getRestaurants = async (): Promise<Restaurant[]> => {
  return new Promise(resolve => setTimeout(() => resolve(mockRestaurants), 500));
};

export const getRestaurantById = async (id: string): Promise<Restaurant | undefined> => {
  return new Promise(resolve => setTimeout(() => resolve(mockRestaurants.find(r => r.id === id)), 300));
};

export const getOrdersByUserId = async (userId: string): Promise<Order[]> => {
  return new Promise(resolve => setTimeout(() => resolve(mockOrders.filter(o => o.userId === userId)), 400));
};

export const getOrderById = async (orderId: string): Promise<Order | undefined> => {
  return new Promise(resolve => setTimeout(() => resolve(mockOrders.find(o => o.id === orderId)), 200));
};

export const createOrder = async (orderData: Omit<Order, 'id' | 'orderDate' | 'status'>): Promise<Order> => {
  return new Promise(resolve => {
    setTimeout(() => {
      const newOrder: Order = {
        ...orderData,
        id: `order-${Date.now()}`,
        orderDate: new Date(),
        status: 'pending',
      };
      mockOrders.push(newOrder);
      resolve(newOrder);
    }, 700);
  });
};
