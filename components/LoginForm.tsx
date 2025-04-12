// // components/LoginForm.tsx
// import { useAuthStore } from "@/store/useAuthStore";
// import { useMutation } from "@apollo/client";
// import LOGIN_MUTATION from "@/graphql/Login.gql";

// export const LoginForm = () => {
//   const setAuth = useAuthStore((state) => state.setAuth);
//   const [login, { loading, error }] = useMutation(LOGIN_MUTATION);

//   const handleLogin = async (e: React.FormEvent) => {
//     e.preventDefault();
//     const result = await login({ variables: { email, password } });
//     const token = result.data.login.token;
//     setAuth(token);
//   };

//   return (
//     <form onSubmit={handleLogin}>
//       {/* поля формы */}
//       <button type="submit" disabled={loading}>
//         Войти
//       </button>
//     </form>
//   );
// };
