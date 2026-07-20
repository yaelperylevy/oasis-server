// Jira Service - Handles all Jira API interactions
const axios = require('axios');
const { JiraServiceError } = require('../utils/errors');

class JiraService {
  /**
   * Create an issue in Jira
   * @param {object} integration - Jira integration config with decrypted token
   * @param {string} projectKey - Jira project key
   * @param {string} title - Issue title/summary
   * @param {string} description - Issue description
   * @param {object} options - Additional options (issueType, severity, etc.)
   */
  static async createIssue(integration, projectKey, title, description, options = {}) {
    try {
      const client = this.createClient(integration);

      const labels = ['nhi-finding', ...(options.labels || [])];
      if (options.severity) {
        labels.push(`severity-${options.severity}`);
      }
      if (options.findingType) {
        labels.push(`finding-type-${options.findingType}`);
      }

      const issueData = {
        fields: {
          project: { key: projectKey },
          summary: title,
          description: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: description ? [{ type: 'text', text: description }] : [],
              },
            ],
          },
          issuetype: { name: options.issueType || 'Task' },
          labels,
        },
      };

      const response = await client.post('/rest/api/3/issue', issueData);

      return {
        id: response.data.id,
        key: response.data.key,
        url: `${integration.jira_instance_url.replace(/\/$/, '')}/browse/${response.data.key}`,
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get issue by key
   */
  static async getIssue(integration, issueKey) {
    try {
      const client = this.createClient(integration);
      const response = await client.get(`/rest/api/3/issue/${issueKey}`);

      return {
        id: response.data.id,
        key: response.data.key,
        summary: response.data.fields.summary,
        status: response.data.fields.status.name,
        created: response.data.fields.created,
        updated: response.data.fields.updated,
        url: `${integration.jira_instance_url.replace(/\/$/, '')}/browse/${response.data.key}`,
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get projects for user
   */
  static async getProjects(integration) {
    try {
      const client = this.createClient(integration);
      const response = await client.get('/rest/api/3/project/search?maxResults=50');

      return response.data.values.map(project => ({
        id: project.id,
        key: project.key,
        name: project.name,
      }));
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get project by key
   */
  static async getProject(integration, projectKey) {
    try {
      const client = this.createClient(integration);
      const response = await client.get(`/rest/api/3/project/${projectKey}`);

      return {
        id: response.data.id,
        key: response.data.key,
        name: response.data.name,
        description: response.data.description,
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Test connection to Jira
   */
  static async testConnection(integration) {
    try {
      const client = this.createClient(integration);
      const response = await client.get('/rest/api/3/myself');
      const projects = await this.getProjects(integration);

      return {
        success: true,
        user: response.data.emailAddress || response.data.accountId,
        projects,
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Create axios client with Jira auth
   */
  static createClient(integration) {
    return axios.create({
      baseURL: integration.jira_instance_url,
      auth: {
        username: integration.jira_email,
        password: integration.jira_api_token,
      },
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      timeout: 10000,
    });
  }

  /**
   * Handle Jira API errors
   */
  static handleError(error) {
    if (error instanceof JiraServiceError) {
      return error;
    }

    let statusCode = 500;
    let message = 'Jira service error';

    if (error.response) {
      statusCode = error.response.status;
      
      if (error.response.status === 401 || error.response.status === 403) {
        message = 'Invalid Jira credentials or insufficient permissions';
      } else if (error.response.status === 404) {
        message = 'Jira project or resource not found';
      } else if (error.response.data?.errorMessages?.length) {
        message = error.response.data.errorMessages[0];
      } else if (error.response.data?.errors && Object.keys(error.response.data.errors).length) {
        message = Object.values(error.response.data.errors)[0];
      }
    } else if (error.code === 'ECONNREFUSED') {
      message = 'Cannot connect to Jira instance';
    } else if (error.message) {
      message = error.message;
    }

    return new JiraServiceError(message, statusCode);
  }
}

module.exports = JiraService;
