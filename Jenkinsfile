pipeline {
    agent { label 'sahakarya-droplet' }

    options {
        disableConcurrentBuilds()
        skipDefaultCheckout()
        timestamps()
        timeout(time: 30, unit: 'MINUTES')
    }

    parameters {
        string(name: 'IMAGE_REPOSITORY', defaultValue: 'ayushnoob/sahakarya', description: 'Docker Hub repository')
        string(name: 'IMAGE_TAG', defaultValue: 'production', description: 'Published image tag to deploy')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    def branch = env.BRANCH_NAME ?: env.GIT_BRANCH?.replaceFirst(/^origin\//, '')
                    if (branch != 'main') {
                        error('Sahakarya production deploys only from main')
                    }
                    def repository = params.IMAGE_REPOSITORY.trim()
                    def tag = params.IMAGE_TAG.trim()
                    if (!repository || !tag) {
                        error('IMAGE_REPOSITORY and IMAGE_TAG are required')
                    }
                    env.SAHAKARYA_IMAGE = "docker.io/${repository}:${tag}"
                }
            }
        }

        stage('Pull published images') {
            steps {
                withCredentials([
                    file(credentialsId: 'sahakarya-production-env', variable: 'PRODUCTION_ENV'),
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKERHUB_USERNAME',
                        passwordVariable: 'DOCKERHUB_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x
                        set -eu
                        docker compose --env-file "$PRODUCTION_ENV" -f compose.production.yaml config --quiet
                        DOCKER_CONFIG=$(mktemp -d)
                        export DOCKER_CONFIG
                        trap 'docker logout >/dev/null 2>&1 || true; rm -r "$DOCKER_CONFIG"' EXIT
                        printf '%s' "$DOCKERHUB_TOKEN" | docker login --username "$DOCKERHUB_USERNAME" --password-stdin
                        docker compose --env-file "$PRODUCTION_ENV" -f compose.production.yaml pull
                    '''
                }
            }
        }

        stage('Deploy to Droplet') {
            steps {
                withCredentials([file(credentialsId: 'sahakarya-production-env', variable: 'PRODUCTION_ENV')]) {
                    sh '''
                        set +x
                        set -eu
                        docker compose --env-file "$PRODUCTION_ENV" -f compose.production.yaml up -d --no-build --pull never
                        app_url=$(docker compose --env-file "$PRODUCTION_ENV" -f compose.production.yaml exec -T web printenv APP_URL)
                        curl --fail --silent --show-error --retry 12 --retry-all-errors --retry-delay 5 --max-time 10 "${app_url%/}/up"
                    '''
                }
            }
        }
    }
}
