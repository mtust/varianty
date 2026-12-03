export type RootStackParamList = {
  Landing: undefined;
  GuestName: undefined;
  EmailAuth: undefined;
  ForgotPassword: { email?: string } | undefined;
  Home: undefined;
  JoinRoom: undefined;
  Lobby: { code: string; isHost: boolean };
  Game: undefined;
  CustomQuestions: undefined;
  History: undefined;
};
