/**
 * User data transfer object.
 */
export interface UserDTO {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'viewer';
}

/**
 * API response wrapper.
 */
export type ApiResponse<T> = {
  success: boolean;
  data: T;
  error?: string;
};

/**
 * Creates a new user.
 * @param {UserDTO} user - The user data.
 * @returns {ApiResponse<UserDTO>} The created user.
 * @route POST /api/users
 */
export async function createUser(user: UserDTO): Promise<ApiResponse<UserDTO>> {
  const response = await fetch('/api/users', {
    method: 'POST',
    body: JSON.stringify(user),
    headers: { 'Content-Type': 'application/json' },
  });
  return response.json();
}

/**
 * Gets a user by ID.
 * @param {number} id - The user ID.
 * @returns {ApiResponse<UserDTO>} The user data.
 * @route GET /api/users/:id
 */
export async function getUser(id: number): Promise<ApiResponse<UserDTO>> {
  const response = await fetch(`/api/users/${id}`);
  return response.json();
}

/**
 * Lists all users.
 * @returns {ApiResponse<UserDTO[]>} The list of users.
 * @route GET /api/users
 */
export async function listUsers(): Promise<ApiResponse<UserDTO[]>> {
  const response = await fetch('/api/users');
  return response.json();
}

/**
 * Deletes a user by ID.
 * @param {number} id - The user ID.
 * @returns {ApiResponse<void>} 
 * @route DELETE /api/users/:id
 */
export async function deleteUser(id: number): Promise<ApiResponse<void>> {
  const response = await fetch(`/api/users/${id}`, { method: 'DELETE' });
  return response.json();
}
