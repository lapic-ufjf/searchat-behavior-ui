/*
 * Copyright (c) 2026, lapic-ufjf
 * Licensed under The MIT License [see LICENSE for details]
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../../config/axios';
import { Box } from '@mui/material';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import RemoveIcon from '@mui/icons-material/Remove';
import { useTranslation } from 'react-i18next';
import { Messages } from 'primereact/messages';
import 'primereact/resources/themes/saga-blue/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';
import GroupSelector from './groupSelector';
import { UserPanel } from './EditUsersArea';

const UNASSIGNED_PANEL = 'unassigned';

const EditGroupArea = ({ ExperimentId }) => {
  const { t } = useTranslation();
  const msgs = useRef(null);
  const [user] = useState(JSON.parse(localStorage.getItem('user')));
  const [groups, setGroups] = useState([]);
  const [usersInExperiment, setUsersInExperiment] = useState([]);
  const [isVisible, setIsVisible] = useState(false);
  const modalUserId = useRef(null);

  const fetchData = useCallback(async () => {
    const allUsersInTasks = [];
    try {
      const response = await api.get(`task/experiment/${ExperimentId.experimentId}/`, {
        headers: { Authorization: `Bearer ${user.accessToken}` },
      });

      const tasks = response.data;
      const generatedGroups = [];

      for (const task of tasks) {
        const response = await api.get(`user-task/task/${task._id}/users`, {
          headers: { Authorization: `Bearer ${user.accessToken}` },
        });

        const users = response.data;
        allUsersInTasks.push(...users);

        generatedGroups.push({
          id: task._id,
          groupName: task.title,
          users: [...users],
        });
      }
      setGroups(generatedGroups);
    } catch (error) {
      console.error('Erro ao buscar dados das Tarefas: ', error);
    }

    try {
      const response = await api.get(`user-experiment/experiment/${ExperimentId.experimentId}/`, {
        headers: { Authorization: `Bearer ${user.accessToken}` },
      });
      const usersInExperimentData = response.data;
      setUsersInExperiment(
        usersInExperimentData.filter(
          (userInExperiment) =>
            !allUsersInTasks.some((userInTask) => userInTask._id === userInExperiment.id),
        ),
      );
    } catch (error) {
      console.error('Erro ao buscar dados dos usuários:', error);
    }
  }, [ExperimentId.experimentId, user.accessToken]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openModal = (userId) => {
    modalUserId.current = userId;
    setIsVisible(true);
  };

  const closeModal = () => {
    setIsVisible(false);
  };

  const addUserToGroup = async (userId, groupId) => {
    try {
      await api.post(
        '/user-task',
        {
          userId: userId,
          taskId: groupId,
        },
        { headers: { Authorization: `Bearer ${user.accessToken}` } },
      );

      fetchData();
    } catch (error) {
      console.error('Erro ao alocar usuário na tarefa: ', error);
    }
    closeModal();
  };

  const removeUserFromGroup = async (userId) => {
    try {
      const group = groups.find((group) => group.users.some((user) => user._id === userId));

      await api.delete(`/user-task?userId=${userId}&taskId=${group.id}`, {
        headers: { Authorization: `Bearer ${user.accessToken}` },
      });

      fetchData();
    } catch (error) {
      console.error('Erro ao remover usuário na tarefa: ', error);
    }
  };

  const moveUserToGroup = async (userId, fromGroupId, toGroupId) => {
    try {
      await api.delete(`/user-task?userId=${userId}&taskId=${fromGroupId}`, {
        headers: { Authorization: `Bearer ${user.accessToken}` },
      });
      await api.post(
        '/user-task',
        { userId: userId, taskId: toGroupId },
        { headers: { Authorization: `Bearer ${user.accessToken}` } },
      );
    } catch (error) {
      console.error('Erro ao mover usuário de grupo: ', error);
    }
    fetchData();
  };

  const handleDropOnGroup = (groupId) => (userId, fromPanelId) => {
    if (fromPanelId === UNASSIGNED_PANEL) {
      addUserToGroup(userId, groupId);
    } else {
      moveUserToGroup(userId, fromPanelId, groupId);
    }
  };

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fill, minmax(340px, 1fr))' },
          gap: 3,
          width: '100%',
        }}
      >
        <UserPanel
          panelId={UNASSIGNED_PANEL}
          title={t('users_in_experiment')}
          users={usersInExperiment}
          onAction={openModal}
          onDropUser={(userId) => removeUserFromGroup(userId)}
          actionIcon={<SwapHorizIcon fontSize="small" />}
          actionLabel={t('assign_to_group', { defaultValue: 'Alocar em um grupo' })}
          emptyMessage={t('no_unassigned_users', {
            defaultValue: 'Todos os participantes já estão em um grupo.',
          })}
          getId={(usr) => usr.id}
        />
        {groups.map((group) => (
          <UserPanel
            key={group.id}
            panelId={group.id}
            title={group.groupName}
            users={group.users}
            onAction={removeUserFromGroup}
            onDropUser={handleDropOnGroup(group.id)}
            actionIcon={<RemoveIcon fontSize="small" />}
            actionLabel={t('remove_from_group', { defaultValue: 'Remover do grupo' })}
            emptyMessage={t('no_users_in_group', { defaultValue: 'Nenhum participante neste grupo.' })}
            getId={(usr) => usr._id}
            destructive
          />
        ))}
      </Box>

      <Box
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          zIndex: 1000,
        }}
      >
        <Messages ref={msgs} />
      </Box>

      <GroupSelector
        userId={modalUserId.current}
        isVisible={isVisible}
        groups={groups}
        addUserToGroup={addUserToGroup}
        closeModal={closeModal}
      />
    </>
  );
};

export default EditGroupArea;
