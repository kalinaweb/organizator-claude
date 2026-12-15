'use client';

import { useState } from 'react';
import { Box, Container, Typography, Button, TextField, Card, InputAdornment, IconButton, Alert, LinearProgress, useMediaQuery, useTheme } from '@mui/material';
import { CheckCircle, Email, Lock, Person, Visibility, VisibilityOff } from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { authApi } from '@/features/auth';
import { enterLocalMode } from '@/lib/auth';
import { pagesApi } from '@/features/pages';
import { listsApi } from '@/features/lists';
import { tasksApi } from '@/features/tasks';
import {
  getLocalPages,
  getAllLocalLists,
  getAllLocalTasks,
  STORAGE_KEYS,
} from '@/lib/storage';

const features = [
  {
    title: 'Организация задач',
    description: 'Создавайте страницы, списки и задачи для структурированного управления проектами',
  },
  {
    title: 'Отслеживание прогресса',
    description: 'Визуальные индикаторы прогресса помогают видеть выполнение задач в реальном времени',
  },
  {
    title: 'Простой интерфейс',
    description: 'Интуитивный дизайн позволяет начать работу без обучения',
  },
];

export default function WelcomePage() {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const syncLocalStorageToServer = async () => {
    const localPages = getLocalPages();
    if (localPages.length === 0) return;

    const pageMapping: Record<string, string> = {};

    // Sync pages
    for (const localPage of localPages) {
      try {
        const serverPage = await pagesApi.create({ title: localPage.title });
        pageMapping[localPage.localId] = serverPage.id;
      } catch (err) {
        console.error('Failed to sync page:', localPage.localId, err);
      }
    }

    // Sync lists
    const localLists = getAllLocalLists();
    const listMapping: Record<string, string> = {};

    for (const localList of localLists) {
      const serverPageId = pageMapping[localList.pageId];
      if (!serverPageId) continue;

      try {
        const serverList = await listsApi.create({
          title: localList.title,
          pageId: serverPageId,
        });
        listMapping[localList.localId] = serverList.id;
      } catch (err) {
        console.error('Failed to sync list:', localList.localId, err);
      }
    }

    // Sync tasks
    const localTasks = getAllLocalTasks();

    for (const localTask of localTasks) {
      const serverListId = listMapping[localTask.listId];
      if (!serverListId) continue;

      try {
        await tasksApi.create({
          title: localTask.title,
          listId: serverListId,
          description: localTask.description,
        });
      } catch (err) {
        console.error('Failed to sync task:', localTask.localId, err);
      }
    }

    // Clear all local storage after successful sync
    localStorage.setItem(STORAGE_KEYS.PAGES, '[]');
    localStorage.setItem(STORAGE_KEYS.LISTS, '[]');
    localStorage.setItem(STORAGE_KEYS.TASKS, '[]');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const { accessToken } = await authApi.login({
          email: formData.email,
          password: formData.password,
        });
        localStorage.setItem('token', accessToken);
      } else {
        const { accessToken } = await authApi.register({
          name: formData.name,
          email: formData.email,
          password: formData.password,
        });
        localStorage.setItem('token', accessToken);

        // Sync local data to server
        setSyncing(true);
        try {
          await syncLocalStorageToServer();
        } catch (err) {
          console.error('Sync failed:', err);
        } finally {
          setSyncing(false);
        }
      }
      router.push('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Произошла ошибка');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [field]: e.target.value });
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        backgroundImage: 'url(/background.svg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1, py: isMobile ? 4 : 8 }}>
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: isMobile ? 4 : 8, 
          minHeight: isMobile ? 'auto' : '80vh',
          flexDirection: isMobile ? 'column' : 'row',
        }}>
          {/* Left side - Hero content */}
          <Box sx={{ 
            flex: isMobile ? 'none' : 1, 
            color: 'text.primary',
            textAlign: isMobile ? 'center' : 'left',
          }}>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 800,
                mb: 3,
                fontSize: { xs: '2rem', md: '3rem' },
                lineHeight: 1.2,
              }}
            >
              Управляйте задачами
              <br />
              эффективно
            </Typography>
            <Typography
              variant="h6"
              sx={{
                mb: 5,
                opacity: 0.95,
                fontWeight: 400,
                lineHeight: 1.6,
                fontSize: isMobile ? '1rem' : undefined,
              }}
            >
              Организуйте работу с помощью страниц, списков и задач.
              Следите за прогрессом в режиме реального времени.
            </Typography>

            <Box sx={{ 
              display: 'flex', 
              flexDirection: 'column', 
              gap: isMobile ? 2 : 3,
            }}>
              {features.map((feature, index) => (
                <Box key={index} sx={{ 
                  display: 'flex', 
                  flexDirection: isMobile ? 'column' : 'row',
                  alignItems: isMobile ? 'center' : 'flex-start',
                  gap: isMobile ? 1 : 1.5,
                  textAlign: isMobile ? 'center' : 'left',
                  px: isMobile ? 1 : 0,
                }}>
                  <CheckCircle sx={{ 
                    fontSize: isMobile ? 32 : 28, 
                    color: 'primary.main',
                  }} />
                  <Box>
                    <Typography variant="h6" sx={{ 
                      fontWeight: 600, 
                      mb: 0.5,
                      fontSize: isMobile ? '1rem' : '1rem',
                    }}>
                      {feature.title}
                    </Typography>
                    <Typography variant="body2" sx={{ 
                      opacity: 0.9,
                      fontSize: isMobile ? '0.875rem' : '0.9375rem',
                      lineHeight: 1.4,
                    }}>
                      {feature.description}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>

          {/* Right side - Auth form */}
          <Box sx={{ 
            flex: 'none', 
            width: isMobile ? '100%' : '450px',
            maxWidth: isMobile ? '100%' : 450,
          }}>
            <Card
              sx={{
                p: isMobile ? 3 : 4,
                borderRadius: 3,
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, textAlign: 'center' }}>
                {isLogin ? 'Вход в систему' : 'Регистрация'}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3, textAlign: 'center' }}>
                {isLogin ? 'Войдите в свой аккаунт' : 'Создайте новый аккаунт'}
              </Typography>

              {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {error}
                </Alert>
              )}

              {syncing && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1, textAlign: 'center' }}>
                    Синхронизация данных...
                  </Typography>
                  <LinearProgress />
                </Box>
              )}

              <Box component="form" onSubmit={handleSubmit}>
                {!isLogin && (
                  <TextField
                    fullWidth
                    label="Имя"
                    value={formData.name}
                    onChange={handleChange('name')}
                    sx={{ mb: 2.5 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Person sx={{ color: 'text.secondary' }} />
                        </InputAdornment>
                      ),
                    }}
                  />
                )}

                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange('email')}
                  required
                  sx={{ mb: 2.5 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Email sx={{ color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  }}
                />

                <TextField
                  fullWidth
                  label="Пароль"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange('password')}
                  required
                  sx={{ mb: 3 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Lock sx={{ color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                

                <Button
                  fullWidth
                  type="submit"
                  variant="outlined"
                  size="large"
                  disabled={loading || syncing}
                  sx={{
                    py: isMobile ? 1.25 : 1.5,
                    fontWeight: 600,
                    fontSize: '1rem',
                    mb: 2,
                    color: 'primary.contrastText',
                    borderColor: 'primary.main',
                    borderWidth: '2px',
                    background: 'primary.main',
                    '&:hover': {
                      borderColor: 'primary.main',
                      borderWidth: '2px',
                      background: 'transparent',
                      color: 'primary.main',
                    },
                  }}
                >
                  {loading ? 'Загрузка...' : isLogin ? 'Войти' : 'Зарегистрироваться'}
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  size="large"
                  onClick={() => {
                    enterLocalMode();
                    router.push('/');
                  }}
                  sx={{
                    py: isMobile ? 1.25 : 1.5,
                    fontWeight: 600,
                    fontSize: '1rem',
                    mb: 2,
                    color: 'primary.contrastText',
                    borderColor: 'primary.main',
                    borderWidth: '2px',
                    background: 'primary.main',
                    '&:hover': {
                      borderColor: 'primary.main',
                      borderWidth: '2px',
                      background: 'transparent',
                      color: 'primary.main',
                    },
                  }}
                >
                  Попробовать без регистрации
                </Button>

                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}{' '}
                    <Button
                      onClick={() => {
                        setIsLogin(!isLogin);
                        setError('');
                        setFormData({ name: '', email: '', password: '' });
                      }}
                      size="small"
                      sx={{ 
                        fontWeight: 600, 
                        textTransform: 'none',
                        color: 'primary.contrastText',
                        borderColor: 'primary.main',
                        borderWidth: '2px',
                        background: 'primary.main',
                        px: 2,
                        '&:hover': {
                          borderColor: 'primary.main',
                          borderWidth: '2px',
                          background: 'transparent',
                          color: 'primary.main',
                        },
                      }}
                    >
                      {isLogin ? 'Зарегистрироваться' : 'Войти'}
                    </Button>
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
