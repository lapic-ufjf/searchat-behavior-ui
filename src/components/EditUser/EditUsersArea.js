/*
 * Copyright (c) 2026, lapic-ufjf
 * Licensed under The MIT License [see LICENSE for details]
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from '../../config/axios';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Paper,
  Snackbar,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import LinkIcon from '@mui/icons-material/Link';
import SaveIcon from '@mui/icons-material/Save';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import SearchIcon from '@mui/icons-material/Search';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import { useTranslation } from 'react-i18next';

const DRAG_MIME = 'application/x-experiment-user';

let activeDragPanelId = null;

const defaultGetId = (usr) => usr.id ?? usr._id;

const getInitial = (usr) => (usr.name || usr.email || '?').trim().charAt(0).toUpperCase();

const matchesSearch = (usr, query) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return `${usr.name || ''} ${usr.email || ''}`.toLowerCase().includes(normalized);
};

const hasDragPayload = (e) => Array.from(e.dataTransfer.types).includes(DRAG_MIME);

export const UserPanel = ({
  title,
  users,
  onAction,
  actionIcon,
  actionLabel,
  emptyMessage,
  getId = defaultGetId,
  destructive = false,
  panelId,
  onDropUser,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [isOver, setIsOver] = useState(false);
  const dragDepth = useRef(0);
  const filteredUsers = useMemo(
    () => users.filter((usr) => matchesSearch(usr, search)),
    [users, search],
  );
  const accent = destructive ? 'error' : 'primary';
  const canDrag = Boolean(panelId);
  const canDrop = Boolean(panelId && onDropUser);

  const acceptsDrag = (e) => canDrop && hasDragPayload(e) && activeDragPanelId !== panelId;

  const handleDragEnter = (e) => {
    if (!acceptsDrag(e)) return;
    e.preventDefault();
    dragDepth.current += 1;
    setIsOver(true);
  };

  const handleDragOver = (e) => {
    if (!acceptsDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragLeave = (e) => {
    if (!acceptsDrag(e)) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setIsOver(false);
  };

  const handleDrop = (e) => {
    if (!acceptsDrag(e)) return;
    e.preventDefault();
    dragDepth.current = 0;
    setIsOver(false);
    activeDragPanelId = null;
    try {
      const { userId, fromPanelId } = JSON.parse(e.dataTransfer.getData(DRAG_MIME));
      if (fromPanelId !== panelId) onDropUser(userId, fromPanelId);
    } catch (error) {
      console.error('Erro ao soltar usuário:', error);
    }
  };

  const handleItemDragStart = (e, usr) => {
    const element = e.currentTarget;
    activeDragPanelId = panelId;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData(DRAG_MIME, JSON.stringify({ userId: getId(usr), fromPanelId: panelId }));
    setTimeout(() => {
      element.style.opacity = '0.5';
    }, 0);
  };

  const handleItemDragEnd = (e) => {
    e.currentTarget.style.opacity = '';
    activeDragPanelId = null;
  };

  return (
    <Paper
      variant="outlined"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      sx={{
        p: 3,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        height: 'min(560px, 70vh)',
        borderRadius: '16px',
        borderColor: isOver ? 'primary.main' : 'divider',
        bgcolor: (theme) =>
          isOver ? alpha(theme.palette.primary.main, 0.04) : theme.palette.background.paper,
        boxShadow: (theme) =>
          isOver ? `inset 0 0 0 1px ${theme.palette.primary.main}` : 'none',
        transition: 'border-color .15s, background-color .15s, box-shadow .15s',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        <Chip size="small" label={users.length} />
      </Box>

      <TextField
        size="small"
        fullWidth
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t('search_by_name_or_email', { defaultValue: 'Pesquisar por nome ou e-mail' })}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
        }}
        sx={{ mb: 2 }}
      />

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        {filteredUsers.length === 0 ? (
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              p: 3,
              border: '2px dashed',
              borderColor: isOver ? 'primary.main' : 'divider',
              borderRadius: '12px',
              color: 'text.secondary',
            }}
          >
            <PeopleOutlineIcon sx={{ fontSize: 36, color: 'text.disabled' }} />
            <Typography variant="body2" align="center">
              {users.length === 0 && emptyMessage
                ? emptyMessage
                : t('no_users_found', { defaultValue: 'Nenhum usuário encontrado.' })}
            </Typography>
          </Box>
        ) : (
          filteredUsers.map((usr) => (
            <Box
              key={getId(usr)}
              draggable={canDrag}
              onDragStart={canDrag ? (e) => handleItemDragStart(e, usr) : undefined}
              onDragEnd={canDrag ? handleItemDragEnd : undefined}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '12px',
                bgcolor: 'background.paper',
                cursor: canDrag ? 'grab' : 'default',
                transition: 'border-color .15s, background-color .15s',
                '&:active': { cursor: canDrag ? 'grabbing' : 'default' },
                '&:hover': {
                  borderColor: `${accent}.main`,
                  bgcolor: (theme) => alpha(theme.palette[accent].main, 0.03),
                },
              }}
            >
              {canDrag && (
                <DragIndicatorIcon fontSize="small" sx={{ color: 'text.disabled', ml: -0.5 }} />
              )}
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  fontSize: 15,
                  fontWeight: 700,
                  color: 'primary.main',
                  bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12),
                }}
              >
                {getInitial(usr)}
              </Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography noWrap sx={{ fontWeight: 600 }}>
                  {usr.name}
                </Typography>
                <Typography noWrap variant="body2" color="text.secondary">
                  {usr.email}
                </Typography>
              </Box>
              <Tooltip title={actionLabel}>
                <IconButton
                  size="small"
                  aria-label={actionLabel}
                  onClick={() => onAction(getId(usr))}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    color: `${accent}.main`,
                    '&:hover': {
                      borderColor: `${accent}.main`,
                      bgcolor: (theme) => alpha(theme.palette[accent].main, 0.08),
                    },
                  }}
                >
                  {actionIcon}
                </IconButton>
              </Tooltip>
            </Box>
          ))
        )}
      </Box>
    </Paper>
  );
};

const EditUserArea = ({ ExperimentId, experimentId }) => {
  const currentExpId = experimentId || ExperimentId?.experimentId;
  const [user] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const { t } = useTranslation();
  const [usersInExperiment, setUsersInExperiment] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [linkCopied, setLinkCopied] = useState(false);
  const [feedback, setFeedback] = useState({ open: false, type: 'success', message: '' });

  const handleCopyInviteLink = () => {
    const link = `${window.location.origin}/join/${currentExpId}`;
    navigator.clipboard.writeText(link).then(() => setLinkCopied(true));
  };

  const fetchData = useCallback(async () => {
    if (!currentExpId || !user?.accessToken) return;
    try {
      const response = await api.get(`user-experiment/experiment/${currentExpId}/`, {
        headers: { Authorization: `Bearer ${user.accessToken}` },
      });
      const usersInExperimentData = response.data;

      const allUsersResponse = await api.get(`user`, {
        headers: { Authorization: `Bearer ${user.accessToken}` },
      });
      const allUsersData = allUsersResponse.data;

      const usersNotInExperiment = allUsersData.filter(
        (usr) => !usersInExperimentData.some((u) => u.id === usr.id),
      );

      setAllUsers(usersNotInExperiment);
      setUsersInExperiment(usersInExperimentData);
    } catch (error) {
      console.error('Erro ao buscar dados dos usuários:', error);
    }
  }, [user?.accessToken, currentExpId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const addUserToExperiment = (userId) => {
    const userToAdd = allUsers.find((u) => u.id === userId);
    if (userToAdd) {
      setUsersInExperiment((prev) => [...prev, userToAdd]);
      setAllUsers((prev) => prev.filter((u) => u.id !== userId));
    }
  };

  const removeUserFromExperiment = (userId) => {
    const userToRemove = usersInExperiment.find((u) => u.id === userId);
    if (userToRemove) {
      setAllUsers((prev) => [...prev, userToRemove]);
      setUsersInExperiment((prev) => prev.filter((u) => u.id !== userId));
    }
  };

  const saveChanges = async () => {
    try {
      await api.patch(
        `user-experiment/update-users/${currentExpId}`,
        { newUsersId: usersInExperiment.map((usr) => usr.id) },
        { headers: { Authorization: `Bearer ${user.accessToken}` } },
      );
      setFeedback({ open: true, type: 'success', message: t('Success') });
    } catch (error) {
      setFeedback({ open: true, type: 'error', message: t('error') });
      console.error('Erro ao salvar alterações:', error);
    }
  };

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 3,
          width: '100%',
        }}
      >
        <UserPanel
          panelId="all"
          title={t('all_users')}
          users={allUsers}
          onAction={addUserToExperiment}
          onDropUser={removeUserFromExperiment}
          actionIcon={<AddIcon fontSize="small" />}
          actionLabel={t('add_participant', { defaultValue: 'Adicionar ao experimento' })}
        />
        <UserPanel
          panelId="experiment"
          title={t('users_in_experiment')}
          users={usersInExperiment}
          onAction={removeUserFromExperiment}
          onDropUser={addUserToExperiment}
          actionIcon={<RemoveIcon fontSize="small" />}
          actionLabel={t('remove_participant', { defaultValue: 'Remover do experimento' })}
          destructive
        />
      </Box>

      <Paper
        variant="outlined"
        sx={{
          p: 2,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 2,
          borderRadius: '16px',
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Button variant="outlined" onClick={handleCopyInviteLink} startIcon={<LinkIcon />}>
          {t('copy_invite_link')}
        </Button>
        <Button variant="contained" onClick={saveChanges} startIcon={<SaveIcon />}>
          {t('save')}
        </Button>
      </Paper>

      <Snackbar
        open={feedback.open}
        autoHideDuration={3000}
        onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
          severity={feedback.type}
          sx={{ width: '100%', borderRadius: 2 }}
        >
          {feedback.message}
        </Alert>
      </Snackbar>

      <Snackbar
        open={linkCopied}
        autoHideDuration={2500}
        onClose={() => setLinkCopied(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="info" sx={{ width: '100%', borderRadius: 2 }}>
          {t('invite_link_copied')}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default EditUserArea;
