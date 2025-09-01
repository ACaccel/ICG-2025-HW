const gouraudFragmentShader = `
    precision mediump float;

    uniform float uClip_x;

    varying vec4 fragcolor;
    varying vec3 mvVertex;

    void main(void) {
        if (mvVertex.x < uClip_x) {
            discard;
        }
        
        gl_FragColor = fragcolor;
    }
`

const gouraudVertexShader = `
    attribute vec3 aVertexPosition;
    attribute vec3 aFrontColor;

    attribute vec3 aVertexNormal;

    uniform mat4 uMVMatrix;
    uniform mat4 uPMatrix;
    uniform vec3 ulightColor;
    uniform vec3 ulightPosition, ulightPosition2, ulightPosition3;

    varying vec4 fragcolor;
    varying vec3 mvVertex;

    void main(void) {
        // only use left-up 3x3 matrix for normal transformation
        mat3 normalMatrix = mat3(uMVMatrix);

        float uMaterialShininess = 16.0;
        vec3 V = -normalize(mvVertex);
        vec3 N = normalize(normalMatrix * aVertexNormal);
        float ka = 0.1;
        float kd = 0.4;
        float ks = 0.3;
        // float ks = 0.3;

        // from model coordinate to world coordinate
        mvVertex = (uMVMatrix * vec4(aVertexPosition, 1.0)).xyz;

        // V, N, L, H
        vec3 L = normalize(ulightPosition - mvVertex);
        vec3 L2 = normalize(ulightPosition2 - mvVertex);
        vec3 L3 = normalize(ulightPosition3 - mvVertex);
        vec3 H = normalize(V + L);
        vec3 H2 = normalize(V + L2);
        vec3 H3 = normalize(V + L3);

        // specular light
        float cosAlpha = max(dot(H, N), 0.0);
        float cosAlpha2 = max(dot(H2, N),0.0);
        float cosAlpha3 = max(dot(H3, N),0.0);
        vec3 specular = ulightColor * ks * pow(cosAlpha, uMaterialShininess);
        vec3 specular2 = ulightColor * ks * pow(cosAlpha2, uMaterialShininess);
        vec3 specular3 = ulightColor * ks * pow(cosAlpha3, uMaterialShininess);

        // diffuse light
        float cosTheta = max(dot(L, N), 0.0);
        float cosTheta2 = max(dot(L2, N), 0.0);
        float cosTheta3 = max(dot(L3, N), 0.0);
        vec3 diffuse = ulightColor * kd * aFrontColor * cosTheta;
        vec3 diffuse2 = ulightColor * kd * aFrontColor * cosTheta2;
        vec3 diffuse3 = ulightColor * kd * aFrontColor * cosTheta3;

        if(dot(L, N) < 0.0){
            specular = vec3(0.0);
        }
        if(dot(L2, N) < 0.0){
            specular2 = vec3(0.0);
        }
        if(dot(L3, N) < 0.0){
            specular3 = vec3(0.0);
        }

        // ambient light
        vec3 ambient = ulightColor * ka * aFrontColor;

        // total light = ambient + diffuse + specular
        vec3 gouraudShading = ambient + 
            diffuse + diffuse2 + diffuse3 + 
            specular + specular2 + specular3;

        fragcolor = vec4(gouraudShading, 1.0);
        gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
    }
`