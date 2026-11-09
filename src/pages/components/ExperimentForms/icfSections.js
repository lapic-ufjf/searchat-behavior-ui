/*
 * Copyright (c) 2026, lapic-ufjf
 * Licensed under The MIT License [see LICENSE for details]
 */

export const LEGACY_SECTION_ID = 'legacy';

export const LEGACY_SECTION = {
  id: LEGACY_SECTION_ID,
  required: false,
  title: 'Texto anterior',
  helper:
    'Este termo foi escrito antes da divisão em seções. Passe o conteúdo para as seções abaixo e esvazie este campo.',
  placeholder: '',
};

export const ICF_SECTIONS = [
  {
    id: 'objective',
    required: true,
    title: 'Objetivo da pesquisa',
    helper: 'Explique em linguagem simples o que o estudo investiga e por que ele é relevante.',
    placeholder: 'Ex.: Esta pesquisa busca entender como as pessoas ...',
  },
  {
    id: 'procedures',
    required: true,
    title: 'Procedimentos',
    helper:
      'Descreva o que o participante fará, quanto tempo levará e se haverá questionários, tarefas ou registro de interações.',
    placeholder:
      'Ex.: Você responderá a um questionário inicial e realizará algumas tarefas. A participação dura cerca de 30 minutos.',
  },
  {
    id: 'risks_benefits',
    required: true,
    title: 'Riscos e benefícios',
    helper:
      'Informe os possíveis riscos e desconfortos (como cansaço, constrangimento ou exposição de dados) e os benefícios diretos ou indiretos da participação.',
    placeholder:
      'Ex.: Os riscos são mínimos e podem incluir cansaço ao responder. Não há benefício direto, mas sua participação contribuirá para ...',
  },
  {
    id: 'rights',
    required: true,
    title: 'Garantias e direitos',
    helper:
      'Deixe claro que a participação é voluntária e que o participante pode recusar ou desistir a qualquer momento, sem prejuízo.',
    placeholder:
      'Ex.: Sua participação é voluntária. Você pode desistir a qualquer momento, sem qualquer prejuízo ...',
  },
  {
    id: 'privacy',
    required: true,
    title: 'Privacidade e uso dos dados',
    helper:
      'Diga quais dados serão coletados, como serão armazenados e protegidos, quem terá acesso e como os resultados serão divulgados.',
    placeholder:
      'Ex.: Seus dados serão armazenados de forma anonimizada e usados apenas para fins científicos ...',
  },
  {
    id: 'contact',
    required: true,
    title: 'Contato do pesquisador',
    helper:
      'Informe nome, instituição e e-mail do responsável pela pesquisa e, se houver, o contato do Comitê de Ética em Pesquisa.',
    placeholder: 'Ex.: Pesquisador responsável: Nome Sobrenome, Instituição, e-mail.',
  },
  {
    id: 'compensation',
    required: false,
    title: 'Ressarcimento e indenização',
    helper:
      'Se houver, descreva ressarcimento de despesas ou pagamento, e o direito a indenização em caso de dano decorrente da pesquisa.',
    placeholder: 'Ex.: A participação não tem custos e não haverá pagamento ...',
  },
];

export const sectionText = (t, section, field) =>
  t(`icf_section_${section.id}_${field}`, { defaultValue: section[field] });

export const stripHtml = (html) =>
  html ? html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() : '';

export const isFilled = (html) => stripHtml(html).length > 0;

const escapeHtml = (text) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const buildIcfHtml = (values, t) => {
  const titleOf = (section) => (t ? sectionText(t, section, 'title') : section.title);
  const legacy = isFilled(values[LEGACY_SECTION_ID]) ? values[LEGACY_SECTION_ID] : '';
  const structured = ICF_SECTIONS.filter((section) => isFilled(values[section.id]))
    .map(
      (section) =>
        `<h3 data-icf-section="${section.id}">${escapeHtml(titleOf(section))}</h3>${values[section.id]}`,
    )
    .join('');
  return legacy + structured;
};

export const parseIcfHtml = (html) => {
  if (!html) return {};
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const knownIds = ICF_SECTIONS.map((section) => section.id);
  const result = {};
  let currentId = LEGACY_SECTION_ID;

  Array.from(doc.body.children).forEach((element) => {
    const markerId = element.tagName === 'H3' ? element.dataset.icfSection : null;
    if (markerId) {
      currentId = knownIds.includes(markerId) ? markerId : LEGACY_SECTION_ID;
      return;
    }
    result[currentId] = (result[currentId] || '') + element.outerHTML;
  });

  return result;
};

export const htmlToSectionList = (html) => {
  const values = parseIcfHtml(html);
  return [LEGACY_SECTION, ...ICF_SECTIONS]
    .filter((section) => isFilled(values[section.id]))
    .map((section) => ({ key: section.id, content: values[section.id] }));
};

export const sectionListToValues = (list) =>
  Object.fromEntries(
    (Array.isArray(list) ? list : [])
      .filter((item) => item && item.key)
      .map((item) => [item.key, item.content || '']),
  );