/*
 * Copyright (c) 2026, lapic-ufjf
 * Licensed under The MIT License [see LICENSE for details]
 */

import { useEffect, useState } from 'react';
import { useParams, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { api } from '../../config/axios';
import {
  Typography,
  Container,
  Paper,
  Button,
  FormControlLabel,
  Checkbox,
  Box,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ICF_SECTIONS, sectionText } from '../components/ExperimentForms/icfSections';

const ICF = () => {
  const { experimentId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [user] = useState(JSON.parse(localStorage.getItem('user')));
  const [icf, setICF] = useState(null);
  const [accepted, setAccepted] = useState(false);
  const [userExperiment, setUserExperiment] = useState(location?.state?.data[0]);
  const { t } = useTranslation();
  const isAuthenticated = !!(
    user &&
    user.expirationTime &&
    new Date().getTime() < user.expirationTime
  );

  if (!isAuthenticated) {
    localStorage.removeItem('user');
  }

  useEffect(() => {
    async function fetchData() {
      try {
        let experiment = (
          await api.get(`experiment/${experimentId}`, {
            headers: {
              Authorization: `Bearer ${user.accessToken}`,
            },
          })
        ).data;

        const icfResponse = (
          await api.get(`icf/experiment/${experimentId}`, {
            headers: {
              Authorization: `Bearer ${user.accessToken}`,
            },
          })
        ).data;

        setICF(icfResponse);

        if (!userExperiment) {
          let response = await api.get(
            `user-experiment?userId=${user.id}&experimentId=${experimentId}`,
            {
              headers: {
                Authorization: `Bearer ${user.accessToken}`,
              },
            },
          );
          const userExperimentsData = response.data;
          setUserExperiment(userExperimentsData);

          if (userExperimentsData?.stepsCompleted?.['icf']) {
            navigate(`/experiments/${experiment._id}/surveys`);
          }
        }
      } catch (error) {
        console.log(error);
        navigate('/experiments');
      }
    }

    if (isAuthenticated) {
      fetchData();
    }
  }, [user?.id, user?.accessToken, userExperiment, experimentId, isAuthenticated, navigate]);

  const handleChange = async (e) => {
    try {
      if (!userExperiment.stepsCompleted) {
        userExperiment.stepsCompleted = {};
      }
      userExperiment.stepsCompleted['icf'] = true;
      await api.patch(`user-experiment/${userExperiment._id}`, userExperiment, {
        headers: { Authorization: `Bearer ${user.accessToken}` },
      });
      navigate(`/experiments/${experimentId}/surveys`);
    } catch (error) {
      console.log(error);
    }
  };

  if (!icf) {
    return (
      <Container maxWidth="md">
        <Paper elevation={3} style={{ padding: '16px' }}>
          <Typography variant="body1">{t('loading_icf')}</Typography>
        </Paper>
      </Container>
    );
  }

  const sectionList = Array.isArray(icf.sections)
    ? icf.sections.filter((section) => section && section.content)
    : [];

  return isAuthenticated ? (
    <Paper elevation={3} style={{ padding: '16px' }}>
      <Container elevation={3} maxWidth="md">
        <Paper elevation={3} style={{ padding: '16px' }}>
          <Typography variant="h5" gutterBottom>
            {icf.title}
          </Typography>

          {sectionList.length > 0 ? (
            sectionList.map((section) => {
              const known = ICF_SECTIONS.find((item) => item.id === section.key);
              return (
                <Box key={section.key} sx={{ mb: 2 }}>
                  {known && (
                    <Typography variant="h6" gutterBottom>
                      {sectionText(t, known, 'title')}
                    </Typography>
                  )}
                  <Typography
                    variant="body1"
                    component="div"
                    className="rich-text-preview"
                    dangerouslySetInnerHTML={{ __html: section.content }}
                  />
                </Box>
              );
            })
          ) : (
            <Typography
              variant="body1"
              component="div"
              className="rich-text-preview"
              sx={{ mb: 2 }}
              dangerouslySetInnerHTML={{ __html: icf.description }}
            />
          )}

          <Typography
            variant="body1"
            component="div"
            className="rich-text-preview"
            gutterBottom
            dangerouslySetInnerHTML={{ __html: icf.icfText }}
          />
          <Typography
            variant="body1"
            component="div"
            className="rich-text-preview"
            gutterBottom
            dangerouslySetInnerHTML={{
              __html: icf.agreementStatement,
            }}
          />
          <FormControlLabel
            control={<Checkbox checked={accepted} onChange={() => setAccepted(!accepted)} />}
            label={t('accept_terms')}
          />
          <Button variant="contained" color="primary" onClick={handleChange} disabled={!accepted}>
            {t('accept_button')}
          </Button>
        </Paper>
      </Container>
    </Paper>
  ) : (
    <Navigate to="/" />
  );
};

export default ICF;
