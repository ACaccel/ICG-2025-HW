const flatFragmentShader = `
    #extension GL_OES_standard_derivatives : enable

	precision mediump float;

    uniform vec3 ulightColor;
    uniform float uClip_x;   

	varying vec3 vFrontColor;
    varying vec3 L, L2, L3;  
	varying vec3 mvVertex;   
	varying vec3 mvNormal;   

    void main(void) {
		// View, Normal, Light, H
		float uMaterialShininess = 16.0;  
		vec3 dx = dFdx(mvVertex);
		vec3 dy = dFdy(mvVertex);
		vec3 crossXY = normalize(cross(dx, dy));
		vec3 V = -normalize(mvVertex);
		vec3 N = normalize(mvNormal);
		float ka = 0.1;
        float kd = 0.6;
        float ks = 0.3;

        vec3 lightH1 = normalize(L + crossXY);
        vec3 lightH2 = normalize(L2 + crossXY);
        vec3 lightH3 = normalize(L3 + crossXY);

        vec3 H1 = normalize(L + V);	
        vec3 H2 = normalize(L2 + V);	
        vec3 H3 = normalize(L3 + V);	
        float cosA = max(dot(lightH1, V), 0.0);
        float cosA2 = max(dot(lightH2, V), 0.0);
        float cosA3 = max(dot(lightH3, V), 0.0);
		vec3 specularLightWeighting = ulightColor * ks * pow(cosA, uMaterialShininess);
        vec3 specularLightWeighting2 = ulightColor * ks * pow(cosA2, uMaterialShininess);
        vec3 specularLightWeighting3 = ulightColor * ks * pow(cosA3, uMaterialShininess);
        
        float diffuseLightWeighting = max(dot(crossXY, L), 0.0);
        float diffuseLightWeighting2 = max(dot(crossXY, L2), 0.0);      
        float diffuseLightWeighting3 = max(dot(crossXY, L3), 0.0);            
        
        float cosAlpha = max(dot(H1, N), 0.0);
        float cosAlpha2 = max(dot(H2, N), 0.0);
        float cosAlpha3 = max(dot(H3, N), 0.0);
        vec3 specular = ulightColor * ks * pow(cosAlpha, uMaterialShininess);
        vec3 specular2 = ulightColor * ks * pow(cosAlpha2, uMaterialShininess);
        vec3 specular3 = ulightColor * ks * pow(cosAlpha3, uMaterialShininess);

        float cosTheta = max(dot(L, N), 0.0);
        float cosTheta2 = max(dot(L2, N), 0.0);
        float cosTheta3 = max(dot(L3, N), 0.0);
        vec3 diffuse = ulightColor * kd * vFrontColor * cosTheta;
        vec3 diffuse2 = ulightColor * kd * vFrontColor * cosTheta2;
        vec3 diffuse3 = ulightColor * kd * vFrontColor * cosTheta3;

        // Cancel specular if light is behind the surface
		if(dot(L, N) < 0.0){
			specular = vec3(0.0);
		}
        if(dot(L2, N) < 0.0){
            specular2 = vec3(0.0);
        }
        if(dot(L3, N) < 0.0){
            specular3 = vec3(0.0);
        }
                    
		vec3 ambient = ulightColor * ka * vFrontColor;

		vec3 totalShading = ambient +
            specular * specularLightWeighting +
            diffuse * diffuseLightWeighting +
            specular2 * specularLightWeighting2 +
            diffuse2 * diffuseLightWeighting2 +
            specular3 * specularLightWeighting3 +
            diffuse3 * diffuseLightWeighting3;
		
        if (mvVertex.x < uClip_x) {
            discard;
        }

        gl_FragColor = vec4(vFrontColor.rgb * totalShading, 1.0);
    }
`

const flatVertexShader = `
    attribute vec3 aVertexPosition; 
    attribute vec3 aFrontColor;     
	attribute vec3 aVertexNormal;   

    uniform mat4 uMVMatrix;         
	uniform mat4 uPMatrix;          
    uniform vec3 ulightPosition, ulightPosition2, ulightPosition3;  

	varying vec3 vFrontColor;     
    varying vec3 L, L2, L3;       
	varying vec3 mvVertex;        
	varying vec3 mvNormal;        

    void main(void) {
		mat3 normalMatrix = mat3(uMVMatrix);
		mvNormal = normalMatrix * aVertexNormal;
		
        mvVertex = (uMVMatrix * vec4(aVertexPosition, 1.0)).xyz;
        
        L = normalize(ulightPosition - mvVertex);
        L2 = normalize(ulightPosition2 - mvVertex);
        L3 = normalize(ulightPosition3 - mvVertex);

		gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
        vFrontColor = aFrontColor;
    }
`