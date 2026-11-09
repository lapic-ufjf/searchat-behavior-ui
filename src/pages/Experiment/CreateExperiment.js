/*
 * Copyright (c) 2026, lapic-ufjf
 * Licensed under The MIT License [see LICENSE for details]
 */

import React, { useEffect, useRef, useState } from 'react';
import * as yaml from 'js-yaml';
import { api } from '../../config/axios';
import {
  Box,
  Typography,
  Stepper,
  Step,
  StepLabel,
  StepConnector,
  stepConnectorClasses,
  Snackbar,
  Alert,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  Paper,
} from '@mui/material';
import { alpha, styled } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import { useTranslation } from 'react-i18next';

import ExperimentTask from '../components/ExperimentForms/ExperimentTask';
import ExperimentQuestionnaire from '../components/ExperimentForms/ExperimentQuestionnaire';
import StepContext from '../components/ExperimentForms/context/StepContext';
import ConfirmCreateExperiment from '../components/ExperimentForms/ConfirmCreateExperiment';
import ExperimentICF from '../components/ExperimentForms/ExperimentICF';
import ExperimentMetadataForm from '../components/ExperimentForms/ExperimentMetadataForm';
import StudyDesignForm from '../components/ExperimentForms/StudyDesignForm';
import {
  AUTOSAVE_STATUS,
  clearExperimentDraft,
  clearExperimentDraftFromServer,
  isExperimentDraftMeaningful,
  loadExperimentDraft,
  loadExperimentDraftFromServer,
  pickFreshestDraft,
  useExperimentDraftAutosave,
} from '../../hooks/useExperimentDraftAutosave';

const PAGE_BG = '#f8f9fb';

const StepsConnector = styled(StepConnector)(({ theme }) => ({
  [`&.${stepConnectorClasses.alternativeLabel}`]: { top: 15 },
  [`& .${stepConnectorClasses.line}`]: {
    borderTopWidth: 2,
    borderRadius: 1,
    borderColor: theme.palette.divider,
    transition: 'border-color .2s',
  },
  [`&.${stepConnectorClasses.active} .${stepConnectorClasses.line}, &.${stepConnectorClasses.completed} .${stepConnectorClasses.line}`]:
    { borderColor: theme.palette.primary.main },
}));

const StepIcon = ({ active, completed, icon }) => (
  <Box
    sx={(theme) => ({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 32,
      height: 32,
      borderRadius: '50%',
      fontSize: 14,
      fontWeight: 700,
      transition: 'all .2s',
      ...(active
        ? {
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            boxShadow: `0 0 0 5px ${alpha(theme.palette.primary.main, 0.18)}`,
          }
        : completed
          ? { bgcolor: alpha(theme.palette.primary.main, 0.12), color: 'primary.main' }
          : { bgcolor: 'background.paper', color: 'text.disabled', border: `1.5px solid ${theme.palette.divider}` }),
    })}
  >
    {completed && !active ? <CheckRoundedIcon sx={{ fontSize: 18 }} /> : icon}
  </Box>
);

const stepLabelSx = (enabled) => ({
  cursor: enabled ? 'pointer' : 'default',
  '& .MuiStepLabel-label': {
    mt: 1,
    fontSize: 14,
    fontWeight: 500,
    color: enabled ? 'text.secondary' : 'text.disabled',
  },
  '& .MuiStepLabel-label.Mui-active': { color: 'text.primary', fontWeight: 700 },
  '& .MuiStepLabel-label.Mui-completed': { color: 'text.primary', fontWeight: 500 },
});

const AutosaveIndicator = ({ status }) => {
  const { t } = useTranslation();

  if (status === AUTOSAVE_STATUS.SAVING) {
    return (
      <Chip
        role="status"
        size="small"
        variant="outlined"
        icon={<CircularProgress size={12} />}
        label={t('autosave_saving')}
        sx={{ color: 'text.secondary', '& .MuiChip-icon': { ml: 1 } }}
      />
    );
  }
  if (status === AUTOSAVE_STATUS.SAVED) {
    return (
      <Chip
        role="status"
        size="small"
        variant="outlined"
        color="success"
        icon={<CloudDoneOutlinedIcon />}
        label={t('autosave_saved')}
      />
    );
  }
  if (status === AUTOSAVE_STATUS.ERROR) {
    return (
      <Chip
        role="status"
        size="small"
        variant="outlined"
        color="warning"
        icon={<CloudOffOutlinedIcon />}
        label={t('autosave_error')}
      />
    );
  }
  return null;
};

const CreateExperiment = () => {
  const { t } = useTranslation();
  const [user] = useState(JSON.parse(localStorage.getItem('user')));
  const [pendingDraft, setPendingDraft] = useState(() => loadExperimentDraft(user?.id));
  const [isDraftPromptOpen, setIsDraftPromptOpen] = useState(() =>
    isExperimentDraftMeaningful(pendingDraft),
  );
  const hasUserActedOnDraftRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const syncWithServerDraft = async () => {
      const serverDraft = await loadExperimentDraftFromServer(user);
      if (cancelled || hasUserActedOnDraftRef.current) return;

      const freshest = pickFreshestDraft(pendingDraft, serverDraft);
      if (freshest && freshest !== pendingDraft) {
        setPendingDraft(freshest);
        setIsDraftPromptOpen(true);
      }
    };

    syncWithServerDraft();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [ExperimentTitle, setExperimentTitle] = useState('');
  const [ExperimentTitleICF, setExperimentTitleICF] = useState('');
  const [ExperimentDescICF, setExperimentDescICF] = useState('');
  const [ExperimentType, setExperimentType] = useState('within-subject');
  const [BtypeExperiment, setBtypeExperiment] = useState('random');
  const [BalancedRuleType, setBalancedRuleType] = useState('score');
  const [BalancedSurveyId, setBalancedSurveyId] = useState('');
  const [BalancedQuestionIds, setBalancedQuestionIds] = useState([]);
  const [ExperimentDesc, setExperimentDesc] = useState('');
  const [ExperimentTasks, setExperimentTasks] = useState([]);
  const [ExperimentSurveys, setExperimentSurveys] = useState([]);

  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [isCurrentStepValid, setIsCurrentStepValid] = useState(true);

  const [saveFailure, setSaveFailure] = useState({ open: false, message: '' });

  const applyDraftValues = (values) => {
    setExperimentTitle(values.ExperimentTitle || '');
    setExperimentTitleICF(values.ExperimentTitleICF || '');
    setExperimentDescICF(values.ExperimentDescICF || '');
    setExperimentType(values.ExperimentType || 'within-subject');
    setBtypeExperiment(values.BtypeExperiment || 'random');
    setBalancedRuleType(values.BalancedRuleType || 'score');
    setBalancedSurveyId(values.BalancedSurveyId || '');
    setBalancedQuestionIds(values.BalancedQuestionIds || []);
    setExperimentDesc(values.ExperimentDesc || '');
    setExperimentTasks(values.ExperimentTasks || []);
    setExperimentSurveys(values.ExperimentSurveys || []);
    setStep(values.step || 0);
    setMaxStep(values.maxStep || 0);
    setCompletedSteps(new Set(values.completedSteps || []));
    setIsDraftPromptOpen(false);
  };

  const handleResumeDraft = () => {
    hasUserActedOnDraftRef.current = true;
    applyDraftValues(pendingDraft);
  };

  const handleDiscardDraft = () => {
    hasUserActedOnDraftRef.current = true;
    clearExperimentDraft(user?.id);
    clearExperimentDraftFromServer(user);
    setIsDraftPromptOpen(false);
  };

  const currentDraftValues = {
    step,
    maxStep,
    completedSteps: [...completedSteps],
    ExperimentTitle,
    ExperimentTitleICF,
    ExperimentDescICF,
    ExperimentType,
    BtypeExperiment,
    BalancedRuleType,
    BalancedSurveyId,
    BalancedQuestionIds,
    ExperimentDesc,
    ExperimentTasks,
    ExperimentSurveys,
  };

  const autosaveStatus = useExperimentDraftAutosave(user, currentDraftValues, {
    enabled: !isDraftPromptOpen,
  });

  const [feedback, setFeedback] = useState({
    open: false,
    message: '',
    severity: 'success',
    isLoading: false,
  });
  const handleCloseFeedback = (event, reason) => {
    if (reason === 'clickaway') return;
    setFeedback({ ...feedback, open: false });
  };

  const getExperimentErrorMessage = (error) => {
    if (!error?.response) {
      return t('experiment_create_network_error');
    }
    const data = error.response.data;
    if (Array.isArray(data?.message)) {
      return data.message.map((msg) => t(msg, { defaultValue: msg })).join(' ');
    }
    if (typeof data?.message === 'string') {
      return t(data.message, { defaultValue: data.message });
    }
    return t('experiment_create_unknown_error');
  };
  const handleDownloadDraftBackup = () => {
    try {
      const yamlContent = yaml.dump(currentDraftValues);
      const blob = new Blob([yamlContent], { type: 'application/x-yaml' });
      const url = window.URL.createObjectURL(blob);
      const slug =
        (ExperimentTitle || 'experimento').trim().replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 60) ||
        'experimento';

      const link = document.createElement('a');
      link.href = url;
      link.download = `draft_${slug}.yaml`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erro ao exportar rascunho:', error);
      setFeedback({
        open: true,
        message: t('draft_export_error'),
        severity: 'error',
        isLoading: false,
      });
    }
  };

  const STEPS = [
    { index: 0, title: t('step_metadata') },
    { index: 1, title: t('ICF') },
    { index: 2, title: t('step_questionnaires') },
    { index: 3, title: t('step_design') },
    { index: 4, title: t('step_tasks') },
    { index: 5, title: t('step_review') },
  ];

  const handleSetStep = (newStep) => {
    if (newStep > step && !isCurrentStepValid) return;
    if (newStep > step) {
      setCompletedSteps((prev) => new Set([...prev, step]));
    }
    setIsCurrentStepValid(true);
    setStep(newStep);
    if (newStep > maxStep) setMaxStep(newStep);
  };

  const handleStepClick = (stepIndex) => {
    if (stepIndex > step && !isCurrentStepValid) return;
    if (stepIndex <= maxStep) setStep(stepIndex);
  };

  const handleCreateExperiment = async () => {
    setFeedback({
      open: true,
      message: t('Creating experiment...'),
      severity: 'info',
      isLoading: true,
    });

    try {
      const experimentIcf = {
        title: ExperimentTitleICF,
        description: ExperimentDescICF,
      };

      await api.post(
        `/experiment`,
        {
          ownerId: user.id,
          name: ExperimentTitle,
          summary: ExperimentDesc,
          typeExperiment: ExperimentType,
          betweenExperimentType: BtypeExperiment,
          balancedRuleType: BtypeExperiment === 'balanced' ? BalancedRuleType : undefined,
          balancedSurveyId: BtypeExperiment === 'balanced' ? BalancedSurveyId || undefined : undefined,
          balancedQuestionIds:
            BtypeExperiment === 'balanced' && BalancedRuleType === 'question'
              ? BalancedQuestionIds
              : undefined,
          surveysProps: ExperimentSurveys,
          tasksProps: ExperimentTasks,
          icf: experimentIcf,
        },
        { headers: { Authorization: `Bearer ${user.accessToken}` } },
      );

      clearExperimentDraft(user?.id);
      clearExperimentDraftFromServer(user);
      setFeedback({
        open: true,
        message: t('Success') || 'Experimento criado!',
        severity: 'success',
        isLoading: false,
      });
      return true;
    } catch (error) {
      console.error('Erro ao criar experimento:', error);
      setFeedback({ open: false, message: '', severity: 'error', isLoading: false });
      setSaveFailure({ open: true, message: getExperimentErrorMessage(error) });
      return false;
    }
  };

  const handleRetryCreateExperiment = () => {
    setSaveFailure({ open: false, message: '' });
    handleCreateExperiment();
  };

  const renderStepper = (visibleSteps, extraSx) => (
    <Stepper
      alternativeLabel
      activeStep={step}
      connector={<StepsConnector />}
      sx={extraSx}
    >
      {visibleSteps.map((s) => (
        <Step key={s.index} completed={completedSteps.has(s.index)}>
          <StepLabel
            StepIconComponent={StepIcon}
            onClick={() => handleStepClick(s.index)}
            sx={stepLabelSx(s.index <= maxStep)}
          >
            {s.title}
          </StepLabel>
        </Step>
      ))}
    </Stepper>
  );

  return (
    <Box sx={{ bgcolor: PAGE_BG, minHeight: 'calc(100vh - 64px)', py: { xs: 2, md: 4 } }}>
      <Dialog open={isDraftPromptOpen} onClose={handleDiscardDraft}>
        <DialogTitle sx={{ fontWeight: 700 }}>{t('resume_draft_title')}</DialogTitle>
        <DialogContent>
          <DialogContentText>{t('resume_draft_message')}</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleDiscardDraft} color="inherit">
            {t('resume_draft_discard')}
          </Button>
          <Button onClick={handleResumeDraft} variant="contained" autoFocus>
            {t('resume_draft_continue')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={saveFailure.open}
        onClose={() => setSaveFailure({ open: false, message: '' })}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>{t('experiment_save_failed_title')}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1 }}>{saveFailure.message}</DialogContentText>
          <DialogContentText>{t('experiment_save_failed_message')}</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={() => setSaveFailure({ open: false, message: '' })}>
            {t('close')}
          </Button>
          <Button variant="outlined" onClick={handleDownloadDraftBackup}>
            {t('download_draft_backup')}
          </Button>
          <Button onClick={handleRetryCreateExperiment} variant="contained" autoFocus>
            {t('retry')}
          </Button>
        </DialogActions>
      </Dialog>

      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
            mb: 3,
            minHeight: 56,
          }}
        >
          <Box>
            <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
              {t('Experiment_create')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('experiment_create_subtitle', {
                defaultValue: 'Siga as etapas para configurar seu experimento.',
              })}
            </Typography>
          </Box>
          <AutosaveIndicator status={autosaveStatus} />
        </Box>

        <Paper
          variant="outlined"
          sx={{
            p: { xs: 2, sm: 3 },
            mb: 3,
            borderRadius: '16px',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          {renderStepper(STEPS, { display: { xs: 'none', sm: 'flex' } })}
          {renderStepper(
            STEPS.filter((s) => s.index >= step - 1 && s.index <= step + 1),
            { display: { xs: 'flex', sm: 'none' } },
          )}
        </Paper>

        <StepContext.Provider
          value={{
            step,
            setStep: handleSetStep,
            handleCreateExperiment,
            ExperimentTitle,
            setExperimentTitle,
            ExperimentType,
            setExperimentType,
            BtypeExperiment,
            setBtypeExperiment,
            BalancedRuleType,
            setBalancedRuleType,
            BalancedSurveyId,
            setBalancedSurveyId,
            BalancedQuestionIds,
            setBalancedQuestionIds,
            ExperimentDesc,
            setExperimentDesc,
            ExperimentTasks,
            setExperimentTasks,
            ExperimentSurveys,
            setExperimentSurveys,
            ExperimentTitleICF,
            setExperimentTitleICF,
            ExperimentDescICF,
            setExperimentDescICF,
            isCurrentStepValid,
            setIsCurrentStepValid,
          }}
        >
          {step === 0 && <ExperimentMetadataForm />}
          {step === 1 && <ExperimentICF />}
          {step === 2 && <ExperimentQuestionnaire />}
          {step === 3 && <StudyDesignForm />}
          {step === 4 && <ExperimentTask />}
          {step === 5 && <ConfirmCreateExperiment />}
        </StepContext.Provider>
      </Container>

      <Snackbar
        open={feedback.open}
        autoHideDuration={feedback.isLoading ? null : 4000}
        onClose={handleCloseFeedback}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleCloseFeedback}
          severity={feedback.severity}
          sx={{ width: '100%', display: 'flex', alignItems: 'center' }}
          icon={feedback.isLoading ? <CircularProgress size={20} color="inherit" /> : undefined}
        >
          {feedback.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CreateExperiment;
