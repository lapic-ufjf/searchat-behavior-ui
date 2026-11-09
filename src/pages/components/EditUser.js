/*
 * Copyright (c) 2026, lapic-ufjf
 * Licensed under The MIT License [see LICENSE for details]
 */

import React, { useState, useEffect } from 'react';
import { Typography, Box, CircularProgress, Tabs, Tab, Container, Paper } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { People, Person, ScienceOutlined } from '@mui/icons-material';
import { useParams } from 'react-router-dom';
import EditUserArea from '../../components/EditUser/EditUsersArea';
import EditGroupArea from '../../components/EditUser/EditGroupArea';
import { useExperimentAuth } from '../../hooks/useExperimentAuth';

const PAGE_BG = '#f8f9fb';

const tabSx = (theme) => ({
  minHeight: 44,
  borderRadius: '10px',
  textTransform: 'none',
  fontWeight: 600,
  color: theme.palette.text.secondary,
  '&.Mui-selected': {
    color: theme.palette.primary.main,
    backgroundColor: alpha(theme.palette.primary.main, 0.08),
  },
});

const EditUser = () => {
  const { experimentId } = useParams();
  const { t } = useTranslation();

  const [user] = useState(() => {
    try {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const [actualStep, setActualStep] = useState(0);

  const { isLoading, isAuthorized, data: experimentData } = useExperimentAuth(experimentId, user);

  const isBetweenManual =
    experimentData?.typeExperiment === 'between-subject' &&
    experimentData?.betweenExperimentType === 'manual';

  useEffect(() => {
    if (isAuthorized && experimentData) {
      if (!isBetweenManual) {
        setActualStep(0);
      }
    }
  }, [isAuthorized, experimentData, isBetweenManual]);

  const handleTabChange = (_event, newValue) => {
    setActualStep(newValue);
  };

  const renderCurrentStep = () => {
    if (actualStep === 1 && isBetweenManual) {
      return <EditGroupArea ExperimentId={{ experimentId }} experimentId={experimentId} />;
    }
    return <EditUserArea ExperimentId={{ experimentId }} experimentId={experimentId} />;
  };

  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '80vh',
          gap: 2,
        }}
      >
        <CircularProgress />
        <Typography variant="body1" color="text.secondary">
          {t('loading')}
        </Typography>
      </Box>
    );
  }

  if (!isAuthorized) return null;

  return (
    <Box sx={{ bgcolor: PAGE_BG, minHeight: 'calc(100vh - 64px)', py: { xs: 2, md: 4 } }}>
      <Container maxWidth="lg">
        <Box sx={{ mb: 3 }}>
          {experimentData?.name && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                mb: 0.5,
                minWidth: 0,
                color: 'text.secondary',
              }}
            >
              <ScienceOutlined fontSize="small" />
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                {experimentData.name}
              </Typography>
            </Box>
          )}
          <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
            {t('edit_participants')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('edit_participants_subtitle', {
              defaultValue:
                'Arraste os usuários entre as colunas ou use os botões. Compartilhe o link de convite com novos participantes.',
            })}
          </Typography>
        </Box>

        {isBetweenManual && (
          <Paper
            variant="outlined"
            sx={{ p: 1, mb: 3, borderRadius: '16px', borderColor: 'divider', bgcolor: 'background.paper' }}
          >
            <Tabs
              value={actualStep}
              onChange={handleTabChange}
              TabIndicatorProps={{ sx: { display: 'none' } }}
              sx={{ minHeight: 44, '& .MuiTabs-flexContainer': { gap: 1 } }}
            >
              <Tab
                icon={<Person />}
                iconPosition="start"
                label={t('edit_participants')}
                sx={tabSx}
              />
              <Tab
                icon={<People />}
                iconPosition="start"
                label={t('edit_groups')}
                sx={tabSx}
              />
            </Tabs>
          </Paper>
        )}

        <Box>{renderCurrentStep()}</Box>
      </Container>
    </Box>
  );
};

export default EditUser;
