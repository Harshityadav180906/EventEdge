import { useAuth } from '../context/AuthContext';

export const useRole = () => {
  const { role } = useAuth();

  return {
    isAdmin: role === 'admin',
    isCoordinator: role === 'coordinator',
    isStudent: role === 'student',
    role // returns current role string
  };
};