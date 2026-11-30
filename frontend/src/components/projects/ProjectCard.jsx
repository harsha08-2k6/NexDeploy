import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatDate } from '../../utils/formatDate';
import { ExternalLink, GitBranch, Terminal } from 'lucide-react';

const ProjectCard = ({ project }) => {
  return (
    <div
      style={{
        backgroundColor: '#141B23',
        border: '1px solid #2A3643',
        borderRadius: '12px',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'transform 0.2s ease, border-color 0.2s ease',
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>
            {project.project_name}
          </h4>
          <StatusBadge status={project.status} />
        </div>

        <div style={{ fontSize: '13px', color: '#93A4B7', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ color: '#647588' }}>Repo:</span>
            <span>{project.repository_owner}/{project.repository_name}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <GitBranch size={14} color="#647588" />
            <span>{project.branch}</span>
            <span style={{ color: '#647588', margin: '0 4px' }}>•</span>
            <Terminal size={14} color="#647588" />
            <span>{project.framework}</span>
          </div>
          {project.deployment_url && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
              <ExternalLink size={14} color="#A3F7D5" />
              <a
                href={project.deployment_url}
                target="_blank"
                rel="noreferrer"
                style={{ color: '#A3F7D5', textDecoration: 'underline' }}
              >
                {project.deployment_url}
              </a>
            </div>
          )}
        </div>
      </div>

      <div style={{ borderTop: '1px solid #202B36', paddingTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '12px', color: '#647588' }}>
          Updated {formatDate(project.updated_at)}
        </span>
        <Link
          to={`/projects/${project.id}`}
          style={{
            fontSize: '13px',
            color: '#21D4C2',
            fontWeight: '500',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          View Details →
        </Link>
      </div>
    </div>
  );
};

export default ProjectCard;
