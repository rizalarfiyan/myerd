export const annotated = `Table users as U [headercolor: #d35400] {
  id int [pk, note: 'Unique user number']
  full_name varchar
}
Table posts {
  user_id int
}
Ref: posts.user_id > users.id [color: #aabbcc]
TableGroup "User Wishlist System" [color: #1E69FD] {
  users
  posts
  Note: '''
  This group manages the user wishlist functionality.
  '''
}
Note todoNote {
'''TODO 1: add rating
TODO 2: add price'''
}`
