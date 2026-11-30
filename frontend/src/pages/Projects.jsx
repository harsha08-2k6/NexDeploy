import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProjects } from '../hooks/useProjects';
import ProjectCard from '../components/projects/ProjectCard';
import { CardSkeleton, Skeleton } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import { Plus, Search, FolderGit2 } from 'lucide-react';

const Projects = () => {
  const navigate = useNavigate();
  const { projects, loading } = useProjects();
  const [search, setSearch] = useState('');

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <Skeleton width="200px" height="28px" />
        <CardSkeleton count={3} />
      </div>
    );
  }

  const filtered = projects.filter(
    (p) =>
      p.project_name.toLowerCase().includes(search.toLowerCase()) ||
      p.repository_name.toLowerCase().includes(search.toLowerCase()) ||
      p.framework.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#E8EEF5', letterSpacing: '-0.02em' }}>Projects</h2>
          <p style={{ color: '#93A4B7', fontSize: '14px', marginTop: '4px' }}>
            Manage your connected repositories and deployed applications.
          </p>
        </div>
        <Link to="/projects/new">
          <Button variant="primary" style={{ height: '44px' }}>
            <Plus size={16} /> New Project
          </Button>
        </Link>
      </div>

      {/* Search Input */}
      <div style={{ position: 'relative', maxWidth: '400px' }}>
        <Search size={16} color="#647588" style={{ position: 'absolute', left: '12px', top: '14px' }} />
        <input
          type="text"
          placeholder="Search by project name, repo or framework..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            height: '44px',
            padding: '0 14px 0 38px',
            backgroundColor: '#141B23',
            border: '1px solid #2A3643',
            borderRadius: '8px',
            color: '#E8EEF5',
            fontSize: '14px',
          }}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No projects match your query"
          description="Create a new deployment or try adjusting your search terms."
          actionLabel="Create Project"
          onAction={() => navigate('/projects/new')}
          icon={FolderGit2}
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Projects;
