export const sample = `Table users {
  id integer [pk, increment]
  name varchar(100)
  email varchar(255) [unique]
  password_hash varchar
  created_at timestamp
}

Table orders {
  id integer [pk, increment]
  user_id integer [ref: > users.id]
  status order_status
  total decimal(10,2)
  created_at timestamp
}

Table order_items {
  id integer [pk, increment]
  order_id integer [ref: > orders.id]
  product_id integer [ref: > products.id]
  quantity integer
  unit_price decimal(10,2)
}

Table addresses {
  id integer [pk, increment]
  user_id integer [ref: > users.id]
  street varchar(255)
  city varchar(100)
  country varchar(100)
  zip_code varchar(20)
}

Table payments {
  id integer [pk, increment]
  order_id integer [ref: > orders.id]
  amount decimal(10,2)
  method varchar(50)
  paid_at timestamp
}

Table products {
  id integer [pk, increment]
  name varchar(150)
  description text
  price decimal(10,2)
  stock integer
  created_at timestamp
}

Enum order_status {
  pending
  paid
  shipped
  delivered
  cancelled
}`
