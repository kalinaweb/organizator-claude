'use client';

import { AppBar, Toolbar, Typography, Button, Box, IconButton, Menu, MenuItem, Avatar, useTheme, useMediaQuery } from '@mui/material';
import { useRouter } from 'next/navigation';
import { Menu as MenuIcon, AccountCircle, Logout, WbSunny, WbSunnyOutlined } from '@mui/icons-material';
import { useState, useEffect } from 'react';
import { useAuth } from '@/features/auth';
import { authApi } from '@/features/auth';
import { isAuthenticated, isLocalMode, logout, exitLocalMode } from '@/lib/auth';
import { useThemeMode } from '@/app/providers';
import type { User } from '@todo-app/shared';

interface TopAppBarProps {
  menuButton?: boolean;
  onMenuClick?: () => void;
  menuOpen?: boolean;
}

export const TopAppBar = ({ menuButton = false, onMenuClick, menuOpen }: TopAppBarProps) => {
  const router = useRouter();
  const { logout: authLogout } = useAuth();
  const { themeMode, toggleTheme } = useThemeMode();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [user, setUser] = useState<User | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [isAuth, setIsAuth] = useState(false);
  const [isLocal, setIsLocal] = useState(false);

  useEffect(() => {
    const authenticated = isAuthenticated();
    const local = isLocalMode();
    setIsAuth(authenticated);
    setIsLocal(local);

    if (authenticated) {
      let mounted = true;
      authApi.getCurrentUser()
        .then(u => mounted && setUser(u))
        .catch(() => {});
      return () => {
        mounted = false;
      };
    }
  }, []);

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleClose();
    if (isLocal && !isAuth) {
      exitLocalMode();
    } else {
      authLogout();
    }
    router.push('/welcome');
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Toolbar sx={{ 
        py: isMobile ? 0.75 : 1,
        px: isMobile ? 1.5 : 2,
      }}>        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 0.75 : 0, flexGrow: 1, pt: 1.25 }}>
          <Box
            sx={{
              width: isMobile ? 32 : 36,
              height: isMobile ? 32 : 36,
              borderRadius: '10px',
              background: 'linear-gradient(135deg, primary.light 0%, primary.main 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 700, fontSize: isMobile ? '1rem' : '1.125rem' }}>
              <svg version="1.1" x="0px" y="0px" viewBox="0 0 60 60" width="35px" height="35px">              
                <g>
                  <path d="M52.2,30c0,12.1-9.9,21.9-22.2,21.9S7.8,42.1,7.8,30S17.7,8.1,30,8.1S52.2,17.9,52.2,30z" fill="none" stroke={theme.palette.text.primary} strokeWidth="5" />
                  <polygon points="46.9,16.5 52.2,21.9 31.1,42.3 25.8,36.9" fill={theme.palette.text.primary} stroke={theme.palette.text.primary} strokeWidth="1" strokeMiterlimit= "4" />
                  <polygon points="18.7,29.7 23.7,24.9 36,37.5 31,42.3" fill={theme.palette.text.primary} stroke={theme.palette.text.primary} strokeWidth="1" strokeMiterlimit= "4" />
                </g>
            </svg>

            </Typography>
          </Box>
          <Typography
            variant="h6"
            component="div"
            sx={{
              fontWeight: 700,
              color: 'text.primary',
              fontSize: isMobile ? '1.125rem' : '1.25rem',
              display: 'block',
            }}
          >
            РГАНИЗАТОР
          </Typography>
        </Box>
        

        <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 0.5 : 1 }}>
          <IconButton onClick={toggleTheme} sx={{ color: 'text.secondary' }}>
            {themeMode === 'dark' ? <WbSunny /> : <WbSunnyOutlined />}
          </IconButton>

          {isAuth && user ? (
            <>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500, mr: 1 }}>
                {user.name || user.email}
              </Typography>
              <IconButton
                onClick={handleMenu}
                sx={{ p: 0 }}
              >
                <Avatar
                  sx={{
                    width: 40,
                    height: 40,
                    background: 'linear-gradient(135deg, secondary.main 0%, secondary.dark 100%)',
                    fontWeight: 600,
                  }}
                >
                  {(user.name || user.email)[0].toUpperCase()}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleClose}
                PaperProps={{
                  sx: {
                    mt: 1.5,
                    borderRadius: 2,
                    minWidth: 200,
                    boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)',
                  },
                }}
              >
                <MenuItem disabled>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {user.email}
                  </Typography>
                </MenuItem>
                <MenuItem onClick={handleLogout} sx={{ mt: 0.5 }}>
                  <Logout fontSize="small" sx={{ mr: 1.5, color: 'text.secondary' }} />
                  <Typography variant="body2">Выйти</Typography>
                </MenuItem>
              </Menu>
            </>
          ) : (
            isLocal && (
              <Button
                variant="outlined"
                size="small"
                onClick={() => {
                  exitLocalMode();
                  router.push('/welcome');
                }}
                sx={{
                  px: 3,
                  py: 1.25,
                  fontWeight: 600,
                  boxShadow: '0px 4px 12px rgba(0, 188, 212, 0.25)',
                  color: 'primary.contrastText',
                }}
              >
                Войти
              </Button>
            )
          )}
        </Box>
        {menuButton && onMenuClick && (
          <IconButton
            onClick={onMenuClick}
            className={menuOpen ? 'hamburger active' : 'hamburger'}
            sx={{ pr: 0, color: 'text.secondary' }}
          >
            <span className='line'></span> 
            <span className='line'></span> 
            <span className='line'></span>
          </IconButton>
        )}
      </Toolbar>
    </AppBar>
  );
};