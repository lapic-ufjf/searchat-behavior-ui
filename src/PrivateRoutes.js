/*
 * Copyright (c) 2026, lapic-ufjf
 * Licensed under The MIT License [see LICENSE for details]
 */

import { useState, React } from 'react';
import { Outlet, useNavigate, Navigate, useLocation, matchPath } from 'react-router-dom';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import AccountCircle from '@mui/icons-material/AccountCircle';
import ListItemButton from '@mui/material/ListItemButton';
import ScienceIcon from '@mui/icons-material/Science';
import Menu from '@mui/material/Menu';
import Drawer from '@mui/material/Drawer';
import MenuItem from '@mui/material/MenuItem';
import MenuIcon from '@mui/icons-material/Menu';
import CssBaseline from '@mui/material/CssBaseline';
import { useTranslation } from 'react-i18next';
import logo from './assets/SearchatBehaviorLogo.png';

import {
  Typography,
  Toolbar,
  AppBar,
  List,
  ListItem,
  ListItemText,
  Divider,
  Box,
  Button,
  IconButton,
} from '@mui/material';
import MailIcon from '@mui/icons-material/Mail';


const drawerWidth = '240';

export function PrivateRoutes(props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isOnTaskPage = !!matchPath('/experiments/:experimentId/tasks/:taskId', location.pathname);

  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));
  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [taskInstructionHandler, setTaskInstructionHandler] = useState(null);
  const { window } = props;

  const isAuthenticated = !!(
    user &&
    user.expirationTime &&
    new Date().getTime() < user.expirationTime
  );

  if (!isAuthenticated) {
    localStorage.removeItem('user');
  }

  const handleDrawerToggle = () => {
    setMobileOpen((prevState) => !prevState);
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    navigate('/');
  };

  const handleEditProfile = () => {
    navigate('/account');
    setAnchorEl(null);
  };
  const handleGoHome = () => {
    navigate('/experiments');
    setAnchorEl(null);
  };

  const handleGoContact = () => {
    navigate('/contact');
    setAnchorEl(null);
  };

  const handleAccountButtonEnter = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleAccountButtonLeave = () => {
    setAnchorEl(null);
  };

  const drawer = (
    <Box onClick={handleDrawerToggle}>
      <Toolbar
        sx={{
          backgroundColor: 'brand.main',
          color: 'white',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Box
          onClick={handleGoHome}
          sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', width: 'fit-content' }}
        >
          <img
            src={logo}
            alt={t('system_name')}
            style={{ height: '42px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }}
          />
        </Box>
      </Toolbar>

      <Divider />
      <List sx={{ px: 1 }}>
        <ListItem disablePadding>
          <ListItemButton onClick={handleGoHome} sx={{ borderRadius: 2, mb: 0.5 }}>
            <ScienceIcon sx={{ mr: 2, color: 'brand.main' }} />
            <ListItemText primary={t('menu_home')} />
          </ListItemButton>
        </ListItem>

        {/* <ListItem disablePadding>
          <ListItemButton onClick={handleGoInstruction} sx={{ borderRadius: 2, mb: 0.5 }}>
            <AutoStoriesIcon sx={{ mr: 2, color: 'brand.main' }} />
            <ListItemText primary={t('menu_instructions')} />
          </ListItemButton>
        </ListItem> */}

        <Divider sx={{ my: 1 }} />

        <ListItem disablePadding>
          <ListItemButton onClick={handleGoContact} sx={{ borderRadius: 2 }}>
            <MailIcon sx={{ mr: 2, color: 'brand.main' }} />
            <ListItemText primary={t('menu_contact')} />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  const container = window !== undefined ? () => window().document.body : undefined;

  return isAuthenticated ? (
    <Box sx={{ display: 'block' }}>
      <CssBaseline />
      <AppBar sx={{ backgroundColor: 'brand.main' }} component="nav">
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ display: { sm: 'none', xs: 'flex', md: 'none' } }}>
            <IconButton
              color="inherit"
              aria-label="abrir lateral"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, textAlign: 'left', display: { sm: 'none', xs: 'flex', md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
          </Box>
          <Box sx={{ flexGrow: 1, display: { xs: 'none', sm: 'flex' }, alignItems: 'center' }}>
            <Box
              onClick={handleGoHome}
              sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', width: 'fit-content' }}
            >
              <img
                src={logo}
                alt={t('system_name')}
                style={{ height: '42px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }}
              />
            </Box>
          </Box>
         <Box
            sx={{
              display: { xs: 'none', sm: 'flex' },
              gap: 1,
              justifyContent: 'flex-start',
              alignItems: 'center',
            }}
          >
            {isOnTaskPage && (
              <Button
                sx={{ color: '#FFD54F', display: 'flex', alignItems: 'center' }}
                onClick={() => taskInstructionHandler?.()}
              >
                {t('task_instructions_title')}
              </Button>
            )}

            <Button
              sx={{ color: '#fff', display: 'flex', alignItems: 'center' }}
              onClick={handleGoHome}
            >
              {t('menu_home')}
            </Button>
            {/* <Button
              sx={{ color: '#fff', display: 'flex', alignItems: 'center' }}
              onClick={handleGoInstruction}
            >
              {t('menu_instructions')}
            </Button> */}

            <Button sx={{ color: '#fff', width: '85px' }} onClick={handleGoContact}>
              {t('menu_contact')}
            </Button>
          </Box>

          <Box sx={{ textAlign: 'right' }}>
            <IconButton
              onClick={handleAccountButtonEnter}
              color="inherit"
              edge="end"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              size="large"
            >
              <Typography noWrap style={{ marginRight: 4 }}>
                {t('hello')}, {`${user?.name.charAt(0).toUpperCase()}${user?.name.slice(1)} `}
              </Typography>
              <AccountCircle />
            </IconButton>
            <Menu
              id="menu-appbar"
              anchorEl={anchorEl}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'left',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'left',
              }}
              open={Boolean(anchorEl)}
              onClose={handleAccountButtonLeave}
            >
              <MenuItem onClick={handleEditProfile}>
                <AccountCircle />
                {t('My_profile')}
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <ExitToAppIcon />
                {t('Logout')}
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>
      <nav>
        <Drawer
          container={container}
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, minWidth: 144 },
          }}
        >
          {drawer}
        </Drawer>
      </nav>
      <Box component="main" sx={{ p: 2 }}>
        <Toolbar />
        <Outlet context={{ registerTaskInstructionHandler: setTaskInstructionHandler }} />
      </Box>
    </Box>
  ) : (
    <Navigate to="/" />
  );
}
