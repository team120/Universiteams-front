import React, { useMemo } from 'react'
import { Anchor, Box, Card, Group, Spoiler, Text, Title } from '@mantine/core'
import { sanitizeRichText } from 'utils/string/sanitizeRichText'

import Dates from 'utils/string/Dates'
import Localize from 'utils/string/Localize'
import Urls from 'utils/string/Urls'
import Project from '@/entities/Project/Project'

interface ProjectAboutProps {
  project: Project
  // Off when a drawer already titles the card
  withTitle?: boolean
}

interface FactProps {
  label: string
  testId: string
  children: React.ReactNode
}

const Fact = ({ label, testId, children }: FactProps) => (
  <Group gap="xs" wrap="nowrap" align="baseline" data-testid={testId}>
    <Text component="dt" size="sm" c="dimmed" style={{ flexShrink: 0 }}>
      {label}
    </Text>
    <Text component="dd" size="sm" m={0} style={{ overflowWrap: 'anywhere' }}>
      {children}
    </Text>
  </Group>
)

const ProjectAbout = ({ project, withTitle = true }: ProjectAboutProps) => {
  const sanitizedDescription = useMemo(
    () => sanitizeRichText(project.description ?? ''),
    [project.description]
  )

  // Neither the API nor the form checks the web, so link it only when it's a real site
  const webHref = Urls.externalHref(project.web)

  return (
    <Card p="md" withBorder>
      {withTitle && (
        <Title order={2} size="h4" mb="sm">
          Acerca del proyecto
        </Title>
      )}

      {sanitizedDescription && (
        <Spoiler maxHeight={160} showLabel="Ver más" hideLabel="Ver menos">
          <div dangerouslySetInnerHTML={{ __html: sanitizedDescription }} />
        </Spoiler>
      )}

      <Box component="dl" m={0} mt="md" data-testid="project-about-facts">
        <Fact label="Creado el" testId="project-about-fact-created">
          {Dates.formatDateInWords(project.creationDate)}
        </Fact>
        {project.endDate && (
          <Fact label="Finaliza el" testId="project-about-fact-end">
            {Dates.formatDateInWords(project.endDate)}
          </Fact>
        )}
        {project.web && (
          <Fact label="Web" testId="project-about-fact-web">
            {webHref ? (
              <Anchor href={webHref} target="_blank" rel="noopener noreferrer" size="sm">
                {project.web}
              </Anchor>
            ) : (
              project.web
            )}
          </Fact>
        )}
        {project.researchDepartments.length > 0 && (
          <Fact label="Departamento" testId="project-about-fact-department">
            {project.researchDepartments.map((department) => department.name).join(', ')}
          </Fact>
        )}
        {project.language && (
          <Fact label="Idioma" testId="project-about-fact-language">
            {Localize.projectLanguage(project.language)}
          </Fact>
        )}
      </Box>
    </Card>
  )
}

export default ProjectAbout
