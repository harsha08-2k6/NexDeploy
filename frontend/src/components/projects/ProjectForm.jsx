import React, { useState } from 'react';
import Button from '../common/Button';

const ProjectForm = ({ initialData = {}, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    project_name: initialData.project_name || '',
    build_command: initialData.build_command || '',
    start_command: initialData.start_command || '',
    application_port: initialData.application_port || 3000,
    health_check_path: initialData.health_check_path || '/',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 14px',
    backgroundColor: '#0B0F14',
    border: '1px solid #2A3643',
    borderRadius: '8px',
    color: '#E8EEF5',
    fontSize: '14px',
    outline: 'none',
    marginTop: '6px',
    marginBottom: '16px',
  };

  return (
    <form onSubmit={handleSubmit}>
      <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
        Project Name
        <input
          type="text"
          name="project_name"
          value={formData.project_name}
          onChange={handleChange}
          required
          style={inputStyle}
        />
      </label>

      <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
        Build Command
        <input
          type="text"
          name="build_command"
          value={formData.build_command}
          onChange={handleChange}
          style={inputStyle}
        />
      </label>

      <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
        Start Command
        <input
          type="text"
          name="start_command"
          value={formData.start_command}
          onChange={handleChange}
          style={inputStyle}
        />
      </label>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
          Port
          <input
            type="number"
            name="application_port"
            value={formData.application_port}
            onChange={handleChange}
            style={inputStyle}
          />
        </label>
        <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
          Health Check Path
          <input
            type="text"
            name="health_check_path"
            value={formData.health_check_path}
            onChange={handleChange}
            style={inputStyle}
          />
        </label>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
        {onCancel && (
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button variant="primary" type="submit">
          Save Settings
        </Button>
      </div>
    </form>
  );
};

export default ProjectForm;
