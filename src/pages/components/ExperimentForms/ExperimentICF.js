/*
 * Copyright (c) 2026, lapic-ufjf
 * Licensed under The MIT License [see LICENSE for details]
 */

import React, { useState, useContext, useEffect, useRef } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  LinearProgress,
  TextField,
  Typography,
  styled,
} from '@mui/material';
import FormStepContainer from '../../../components/Forms/FormStepContainer';
import { useTranslation } from 'react-i18next';
import ReactQuill from 'react-quill';
import StepContext from './context/StepContext';
import 'react-quill/dist/quill.snow.css';
import {
  ArrowBack,
  ArrowForward,
  CheckCircle,
  ExpandMore,
  RadioButtonUnchecked,
  Save as SaveIcon,
} from '@mui/icons-material';
import {
  ICF_SECTIONS,
  LEGACY_SECTION,
  LEGACY_SECTION_ID,
  buildIcfHtml,
  isFilled,
  parseIcfHtml,
  sectionText,
} from './icfSections';

const QUILL_MODULES = {
  toolbar: [
    ['bold', 'italic', 'underline', 'link'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['clean'],
  ],
};

const EditorContainer = styled('div')(({ theme }) => ({
  '& .ql-toolbar.ql-snow': {
    border: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.grey[50],
    borderRadius: '10px 10px 0 0',
  },
  '& .ql-container.ql-snow': {
    border: `1px solid ${theme.palette.divider}`,
    borderTop: 'none',
    borderRadius: '0 0 10px 10px',
    backgroundColor: '#fff',
    fontSize: 15,
  },
  '& .ql-editor': {
    minHeight: 160,
    fontFamily: theme.typography.fontFamily,
    lineHeight: 1.6,
    color: theme.palette.text.primary,
  },
  '& .ql-editor.ql-blank::before': {
    fontStyle: 'normal',
    color: theme.palette.text.disabled,
  },
  '&:focus-within .ql-toolbar.ql-snow, &:focus-within .ql-container.ql-snow': {
    borderColor: theme.palette.primary.main,
  },
}));

const accordionSx = {
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: '12px',
  bgcolor: 'background.paper',
  '&:before': { display: 'none' },
  '&:first-of-type, &:last-of-type': { borderRadius: '12px' },
  '&.Mui-expanded': { borderColor: 'primary.main' },
};

const getInitialExpanded = (parsed) => {
  if (isFilled(parsed[LEGACY_SECTION_ID])) return LEGACY_SECTION_ID;
  const firstFilled = ICF_SECTIONS.find((section) => isFilled(parsed[section.id]));
  return (firstFilled || ICF_SECTIONS[0]).id;
};

const ExperimentICF = () => {
  const {
    step,
    setStep,
    ExperimentTitleICF,
    setExperimentTitleICF,
    ExperimentDescICF,
    setExperimentDescICF,
    isEditMode,
    handleSaveExperiment,
    setIsCurrentStepValid,
  } = useContext(StepContext);

  const { t } = useTranslation();
  const [isValidTitleExp, setIsValidTitleExp] = useState(true);
  const [sections, setSections] = useState(() => parseIcfHtml(ExperimentDescICF));
  const sectionsRef = useRef(sections);
  const lastEmittedRef = useRef(ExperimentDescICF);
  const [expanded, setExpanded] = useState(() => getInitialExpanded(sections));

  const requiredSections = ICF_SECTIONS.filter((section) => section.required);
  const filledRequired = requiredSections.filter((section) => isFilled(sections[section.id])).length;
  const hasLegacyContent = isFilled(sections[LEGACY_SECTION_ID]);
  const hasContent = filledRequired === requiredSections.length || hasLegacyContent;
  const visibleSections = hasLegacyContent ? [LEGACY_SECTION, ...ICF_SECTIONS] : ICF_SECTIONS;

  const isValidFormExperiment =
    isValidTitleExp && ExperimentTitleICF?.trim().length > 0 && hasContent;

  const handleNameChangeTitle = (e) => {
    const value = e.target.value;
    setExperimentTitleICF(value);
    setIsValidTitleExp(value.trim().length > 0);
  };

  const handleSectionChange = (id, value) => {
    const next = { ...sectionsRef.current, [id]: value };
    sectionsRef.current = next;
    setSections(next);
    const html = buildIcfHtml(next, t);
    lastEmittedRef.current = html;
    setExperimentDescICF(html);
  };

  const handleNextExperiment = () => {
    setStep(step + 1);
  };

  const handleBackResearcher = () => {
    setStep(step - 1);
  };

  useEffect(() => {
    if (ExperimentDescICF === lastEmittedRef.current) return;
    lastEmittedRef.current = ExperimentDescICF;
    const parsed = parseIcfHtml(ExperimentDescICF);
    sectionsRef.current = parsed;
    setSections(parsed);
    setExpanded(getInitialExpanded(parsed));
  }, [ExperimentDescICF]);

  useEffect(() => {
    setIsCurrentStepValid(isValidFormExperiment);
  }, [isValidFormExperiment, setIsCurrentStepValid]);

  return (
    <FormStepContainer>
      <Typography variant="h6" align="center" sx={{ mb: 1 }}>
        {t('ICF')}
      </Typography>

      <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 2 }}>
        {t('icf_intro', {
          defaultValue:
            'Divida o termo em seções claras. O participante lerá todas elas, na ordem abaixo, antes de aceitar participar.',
        })}
      </Typography>

      <TextField
        label={t('Experiment_title_ICF')}
        error={!isValidTitleExp}
        helperText={!isValidTitleExp ? t('invalid_name_message') : ''}
        variant="outlined"
        fullWidth
        margin="normal"
        value={ExperimentTitleICF}
        onChange={handleNameChangeTitle}
        required
      />

      <Box sx={{ width: '100%', mt: 2, mb: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>
          {t('icf_progress', {
            filled: filledRequired,
            total: requiredSections.length,
            defaultValue: '{{filled}} de {{total}} seções obrigatórias preenchidas',
          })}
        </Typography>
        <LinearProgress
          variant="determinate"
          value={(filledRequired / requiredSections.length) * 100}
          sx={{ height: 6, borderRadius: '3px' }}
        />
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, width: '100%', mb: 2 }}>
        {visibleSections.map((section) => (
          <Accordion
            key={section.id}
            expanded={expanded === section.id}
            onChange={(_, isOpen) => setExpanded(isOpen ? section.id : false)}
            disableGutters
            elevation={0}
            sx={accordionSx}
          >
            <AccordionSummary expandIcon={<ExpandMore />} sx={{ px: 2, minHeight: 56 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%' }}>
                {isFilled(sections[section.id]) ? (
                  <CheckCircle color="primary" fontSize="small" />
                ) : (
                  <RadioButtonUnchecked fontSize="small" sx={{ color: 'text.disabled' }} />
                )}
                <Typography sx={{ fontWeight: 600 }}>{sectionText(t, section, 'title')}</Typography>
                {section.id !== LEGACY_SECTION_ID && (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={
                      section.required
                        ? t('icf_required', { defaultValue: 'Obrigatório' })
                        : t('icf_optional', { defaultValue: 'Opcional' })
                    }
                    sx={{ ml: 'auto', mr: 1 }}
                  />
                )}
              </Box>
            </AccordionSummary>
            <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {sectionText(t, section, 'helper')}
              </Typography>
              {expanded === section.id && (
                <EditorContainer>
                  <ReactQuill
                    theme="snow"
                    modules={QUILL_MODULES}
                    value={sections[section.id] || ''}
                    onChange={(value) => handleSectionChange(section.id, value)}
                    placeholder={sectionText(t, section, 'placeholder')}
                  />
                </EditorContainer>
              )}
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: isEditMode ? 'flex-end' : 'space-between',
          alignItems: 'center',
          mt: 3,
          pt: 2,
          borderTop: '1px solid #e0e0e0',
          width: '100%',
        }}
      >
        {!isEditMode && (
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<ArrowBack />}
            onClick={handleBackResearcher}
          >
            {t('back')}
          </Button>
        )}

        {isEditMode ? (
          <Button
            variant="contained"
            color="success"
            onClick={handleSaveExperiment}
            disabled={!isValidFormExperiment}
            startIcon={<SaveIcon />}
          >
            {t('save')}
          </Button>
        ) : (
          <Button
            variant="contained"
            color="primary"
            onClick={handleNextExperiment}
            disabled={!isValidFormExperiment}
            endIcon={<ArrowForward />}
          >
            {t('next')}
          </Button>
        )}
      </Box>
    </FormStepContainer>
  );
};

export default ExperimentICF;
